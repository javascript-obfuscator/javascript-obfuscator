import { inject, injectable, injectFromBase } from 'inversify';
import { ServiceIdentifiers } from '../../container/ServiceIdentifiers';

import * as estraverse from '@javascript-obfuscator/estraverse';
import * as ESTree from 'estree';

import { TNodeWithLexicalScope } from '../../types/node/TNodeWithLexicalScope';

import { IIdentifierReplacer } from '../../interfaces/node-transformers/rename-identifiers-transformers/replacer/IIdentifierReplacer';
import { IOptions } from '../../interfaces/options/IOptions';
import { IRandomGenerator } from '../../interfaces/utils/IRandomGenerator';
import { IVisitor } from '../../interfaces/node-transformers/IVisitor';

import { NodeTransformationStage } from '../../enums/node-transformers/NodeTransformationStage';

import { AbstractNodeTransformer } from '../AbstractNodeTransformer';
import { NodeGuards } from '../../node/NodeGuards';
import { NodeLexicalScopeUtils } from '../../node/NodeLexicalScopeUtils';
import { NodeMetadata } from '../../node/NodeMetadata';

/**
 * replaces:
 *     label: {
 *          for (var i = 0; i < 1000; i++) {
 *              break label;
 *          }
 *     }
 *
 * on:
 *     _0x12d45f: {
 *          for (var i = 0; i < 1000; i++) {
 *              break _0x12d45f;
 *          }
 *     }
 *
 */
@injectFromBase()
@injectable()
export class LabeledStatementTransformer extends AbstractNodeTransformer {
    /**
     * @type {IIdentifierReplacer}
     */
    private readonly identifierReplacer: IIdentifierReplacer;

    /**
     * @param {IIdentifierReplacer} identifierReplacer
     * @param {IRandomGenerator} randomGenerator
     * @param {IOptions} options
     */
    public constructor(
        @inject(ServiceIdentifiers.IIdentifierReplacer) identifierReplacer: IIdentifierReplacer,
        @inject(ServiceIdentifiers.IRandomGenerator) randomGenerator: IRandomGenerator,
        @inject(ServiceIdentifiers.IOptions) options: IOptions
    ) {
        super(randomGenerator, options);

        this.identifierReplacer = identifierReplacer;
    }

    /**
     * Labels are not visible inside nested functions and static blocks
     *
     * @param {Node} node
     * @returns {boolean}
     */
    private static isLabelsBoundaryNode(node: ESTree.Node): boolean {
        return NodeGuards.isNodeWithLexicalScope(node) || NodeGuards.isStaticBlockNode(node);
    }

    /**
     * @param {LabeledStatement} labeledStatementNode
     * @returns {boolean}
     */
    private static isNestedLabeledStatement(labeledStatementNode: ESTree.LabeledStatement): boolean {
        let node: ESTree.Node | undefined = labeledStatementNode.parentNode;

        while (node && !LabeledStatementTransformer.isLabelsBoundaryNode(node)) {
            if (NodeGuards.isLabeledStatementNode(node)) {
                return true;
            }

            node = node.parentNode;
        }

        return false;
    }

    /**
     * @param {NodeTransformationStage} nodeTransformationStage
     * @returns {IVisitor | null}
     */
    public getVisitor(nodeTransformationStage: NodeTransformationStage): IVisitor | null {
        switch (nodeTransformationStage) {
            case NodeTransformationStage.RenameIdentifiers:
                return {
                    enter: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node | undefined => {
                        if (parentNode && NodeGuards.isLabeledStatementNode(node)) {
                            return this.transformNode(node, parentNode);
                        }
                    }
                };

            default:
                return null;
        }
    }

    /**
     * @param {LabeledStatement} labeledStatementNode
     * @param {NodeGuards} parentNode
     * @returns {NodeGuards}
     */
    public transformNode(labeledStatementNode: ESTree.LabeledStatement, parentNode: ESTree.Node): ESTree.Node {
        const lexicalScopeNode: TNodeWithLexicalScope | undefined =
            NodeLexicalScopeUtils.getLexicalScope(labeledStatementNode);

        // Nested labels are renamed together with the outermost label
        if (!lexicalScopeNode || LabeledStatementTransformer.isNestedLabeledStatement(labeledStatementNode)) {
            return labeledStatementNode;
        }

        this.preserveIgnoredLabels(labeledStatementNode, lexicalScopeNode);
        this.renameLabels(labeledStatementNode, lexicalScopeNode);

        return labeledStatementNode;
    }

    /**
     * Labels of ignored nodes keep their names, so these names can't be given to other labels
     *
     * @param {LabeledStatement} outermostLabeledStatementNode
     * @param {TNodeWithLexicalScope} lexicalScopeNode
     */
    private preserveIgnoredLabels(
        outermostLabeledStatementNode: ESTree.LabeledStatement,
        lexicalScopeNode: TNodeWithLexicalScope
    ): void {
        estraverse.traverse(outermostLabeledStatementNode, {
            enter: (node: ESTree.Node): estraverse.VisitorOption | void => {
                if (LabeledStatementTransformer.isLabelsBoundaryNode(node)) {
                    return estraverse.VisitorOption.Skip;
                }

                if (NodeGuards.isLabeledStatementNode(node) && NodeMetadata.isIgnoredNode(node)) {
                    this.identifierReplacer.preserveNameForLexicalScope(node.label, lexicalScopeNode);
                }
            }
        });
    }

    /**
     * Each label identifier is visited only once, because a new name of a label
     * can be equal to an original name of another label
     *
     * @param {LabeledStatement} outermostLabeledStatementNode
     * @param {TNodeWithLexicalScope} lexicalScopeNode
     */
    private renameLabels(
        outermostLabeledStatementNode: ESTree.LabeledStatement,
        lexicalScopeNode: TNodeWithLexicalScope
    ): void {
        const newLabelNames: Map<string, string> = new Map();

        estraverse.traverse(outermostLabeledStatementNode, {
            enter: (node: ESTree.Node, parentNode: ESTree.Node | null): estraverse.VisitorOption | void => {
                if (LabeledStatementTransformer.isLabelsBoundaryNode(node)) {
                    return estraverse.VisitorOption.Skip;
                }

                if (NodeGuards.isLabeledStatementNode(node)) {
                    // Labels with the same name can't be nested, so the previous one is already out of scope
                    newLabelNames.set(
                        node.label.name,
                        NodeMetadata.isIgnoredNode(node)
                            ? node.label.name
                            : this.getNewLabelName(node.label, lexicalScopeNode)
                    );
                }

                if (parentNode && NodeGuards.isLabelIdentifierNode(node, parentNode)) {
                    node.name = newLabelNames.get(node.name) ?? node.name;
                }
            }
        });
    }

    /**
     * @param {Identifier} labelIdentifierNode
     * @param {TNodeWithLexicalScope} lexicalScopeNode
     * @returns {string}
     */
    private getNewLabelName(labelIdentifierNode: ESTree.Identifier, lexicalScopeNode: TNodeWithLexicalScope): string {
        this.identifierReplacer.storeLocalName(labelIdentifierNode, lexicalScopeNode);

        return this.identifierReplacer.replace(labelIdentifierNode, lexicalScopeNode).name;
    }
}
