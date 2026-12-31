import { inject, injectable, injectFromBase } from 'inversify';
import { ServiceIdentifiers } from '../../container/ServiceIdentifiers';

import * as ESTree from 'estree';
import * as estraverse from '@javascript-obfuscator/estraverse';

import { IRenamePropertiesReplacer } from '../../interfaces/node-transformers/rename-properties-transformers/replacer/IRenamePropertiesReplacer';
import { IOptions } from '../../interfaces/options/IOptions';
import { IRandomGenerator } from '../../interfaces/utils/IRandomGenerator';
import { IVisitor } from '../../interfaces/node-transformers/IVisitor';

import { NodeTransformationStage } from '../../enums/node-transformers/NodeTransformationStage';
import { RenamePropertiesMode } from '../../enums/node-transformers/rename-properties-transformers/RenamePropertiesMode';

import { AbstractNodeTransformer } from '../AbstractNodeTransformer';
import { NodeGuards } from '../../node/NodeGuards';
import { NodeLiteralUtils } from '../../node/NodeLiteralUtils';
import { NodeMetadata } from '../../node/NodeMetadata';
import { VMConditionalCommentObfuscatingGuard } from '../preparing-transformers/obfuscating-guards/VMConditionalCommentObfuscatingGuard';

@injectFromBase()
@injectable()
export class RenamePropertiesTransformer extends AbstractNodeTransformer {
    /**
     * @type {IRenamePropertiesReplacer}
     */
    private readonly renamePropertiesReplacer: IRenamePropertiesReplacer;

    /**
     * @param {IRenamePropertiesReplacer} renamePropertiesReplacer
     * @param {IRandomGenerator} randomGenerator
     * @param {IOptions} options
     */
    public constructor(
        @inject(ServiceIdentifiers.IRenamePropertiesReplacer) renamePropertiesReplacer: IRenamePropertiesReplacer,
        @inject(ServiceIdentifiers.IRandomGenerator) randomGenerator: IRandomGenerator,
        @inject(ServiceIdentifiers.IOptions) options: IOptions
    ) {
        super(randomGenerator, options);

        this.renamePropertiesReplacer = renamePropertiesReplacer;
    }

    /**
     * @param {TNode} propertyNode
     * @param {ESTree.Expression} propertyKeyNode
     * @returns {boolean}
     */
    private static isValidPropertyNode<
        TNode extends ESTree.Property | ESTree.PropertyDefinition | ESTree.MemberExpression | ESTree.MethodDefinition
    >(
        propertyNode: TNode,
        propertyKeyNode: ESTree.Expression | ESTree.PrivateIdentifier
    ): propertyKeyNode is ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier {
        if (NodeGuards.isIdentifierNode(propertyKeyNode) && propertyNode.computed) {
            return false;
        }

        return true;
    }

    /**
     * @param {[number, number]} range
     * @param {[number, number][]} ranges
     * @returns {boolean}
     */
    private static isWithinRanges(range: [number, number], ranges: [number, number][]): boolean {
        return ranges.some(([start, end]: [number, number]) => range[0] >= start && range[1] <= end);
    }

    /**
     * @param {NodeTransformationStage} nodeTransformationStage
     * @returns {IVisitor | null}
     */
    public getVisitor(nodeTransformationStage: NodeTransformationStage): IVisitor | null {
        switch (nodeTransformationStage) {
            case NodeTransformationStage.Preparing:
                return {
                    enter: (node: ESTree.Node, parentNode: ESTree.Node | null): void => {
                        if (parentNode) {
                            this.prepareNode(node, parentNode);
                        }
                    }
                };

            case NodeTransformationStage.RenameProperties:
                return {
                    enter: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node | undefined => {
                        if (parentNode) {
                            return this.transformNode(node, parentNode);
                        }
                    },
                    leave: (node: ESTree.Node): void => {
                        if (NodeGuards.isProgramNode(node)) {
                            this.renameKnownPropertiesInsideMarkedRanges(node);
                        }
                    }
                };

            default:
                return null;
        }
    }

    /**
     * @param {Node} node
     * @param {Node} parentNode
     */
    // eslint-disable-next-line complexity
    public prepareNode(node: ESTree.Node, parentNode: ESTree.Node): void {
        if (
            (NodeGuards.isPropertyNode(parentNode) && parentNode.key === node) ||
            (NodeGuards.isMemberExpressionNode(parentNode) && parentNode.property === node) ||
            (NodeGuards.isMethodDefinitionNode(parentNode) && parentNode.key === node) ||
            (NodeGuards.isPropertyDefinitionNode(parentNode) && parentNode.key === node) ||
            // `#foo in bar`, the only place of a private name outside of a property
            NodeGuards.isPrivateIdentifierNode(node)
        ) {
            NodeMetadata.set(node, { propertyKeyToRenameNode: true });
            this.analyzeReservedPropertyNames(node);

            return;
        }

        if (this.options.renamePropertiesMode === RenamePropertiesMode.Safe) {
            this.analyzeAutoExcludedPropertyNames(node, parentNode);
        }
    }

    /**
     * @param {Node} node
     * @param {NodeGuards} parentNode
     * @returns {Node}
     */
    // eslint-disable-next-line complexity
    public transformNode(node: ESTree.Node, parentNode: ESTree.Node): ESTree.Node {
        if (
            !NodeGuards.isIdentifierNode(node) &&
            !NodeGuards.isLiteralNode(node) &&
            !NodeGuards.isPrivateIdentifierNode(node)
        ) {
            return node;
        }

        if (!NodeMetadata.isPropertyKeyToRenameNode(node)) {
            return node;
        }

        const isPropertyNode = NodeGuards.isPropertyNode(parentNode);
        const isPropertyLikeNode =
            isPropertyNode ||
            NodeGuards.isPropertyDefinitionNode(parentNode) ||
            NodeGuards.isMemberExpressionNode(parentNode) ||
            NodeGuards.isMethodDefinitionNode(parentNode);

        if (isPropertyLikeNode && !RenamePropertiesTransformer.isValidPropertyNode(parentNode, node)) {
            return node;
        }

        if (isPropertyNode) {
            parentNode.shorthand = false;
        }

        return this.renamePropertiesReplacer.replace(node);
    }

    /**
     * @param {ESTree.Program} programNode
     */
    private renameKnownPropertiesInsideMarkedRanges(programNode: ESTree.Program): void {
        if (this.options.vmObfuscation === true) {
            return;
        }

        const markedRanges: [number, number][] = VMConditionalCommentObfuscatingGuard.collectMarkedRanges(programNode);

        if (!markedRanges.length) {
            return;
        }

        estraverse.replace(programNode, {
            enter: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node => {
                if (!parentNode || !node.range || !RenamePropertiesTransformer.isWithinRanges(node.range, markedRanges)) {
                    return node;
                }

                return this.renameKnownPropertyNode(node, parentNode);
            }
        });
    }

    /**
     * @param {Node} node
     * @param {Node} parentNode
     * @returns {Node}
     */
    private renameKnownPropertyNode(node: ESTree.Node, parentNode: ESTree.Node): ESTree.Node {
        if (NodeGuards.isPrivateIdentifierNode(node)) {
            return this.renamePropertiesReplacer.replaceKnown(node);
        }

        const isPropertyLikeNode =
            NodeGuards.isPropertyNode(parentNode) ||
            NodeGuards.isPropertyDefinitionNode(parentNode) ||
            NodeGuards.isMemberExpressionNode(parentNode) ||
            NodeGuards.isMethodDefinitionNode(parentNode);

        if (!isPropertyLikeNode) {
            return node;
        }

        const propertyKeyNode: ESTree.Expression | ESTree.PrivateIdentifier =
            NodeGuards.isMemberExpressionNode(parentNode) ? parentNode.property : parentNode.key;

        if (propertyKeyNode !== node) {
            return node;
        }

        if (!RenamePropertiesTransformer.isValidPropertyNode(parentNode, propertyKeyNode)) {
            return node;
        }

        if (NodeGuards.isPropertyNode(parentNode)) {
            parentNode.shorthand = false;
        }

        return this.renamePropertiesReplacer.replaceKnown(propertyKeyNode);
    }

    /**
     * @param {Node} node
     */
    private analyzeReservedPropertyNames(node: ESTree.Node): void {
        if (NodeGuards.isIdentifierNode(node) || NodeGuards.isPrivateIdentifierNode(node)) {
            this.renamePropertiesReplacer.preserveReservedPropertyName(node.name);
        } else if (NodeGuards.isLiteralNode(node) && NodeLiteralUtils.isStringLiteralNode(node)) {
            this.renamePropertiesReplacer.preserveReservedPropertyName(node.value);
        }
    }

    /**
     * @param {Node} node
     * @param {Node} parentNode
     */
    private analyzeAutoExcludedPropertyNames(node: ESTree.Node, parentNode: ESTree.Node): void {
        if (!NodeGuards.isLiteralNode(node) || !NodeLiteralUtils.isStringLiteralNode(node)) {
            return;
        }

        this.renamePropertiesReplacer.excludePropertyName(node.value);
    }
}
