import { inject, injectable, injectFromBase } from 'inversify';
import { ServiceIdentifiers } from '../../container/ServiceIdentifiers';

import * as estraverse from '@javascript-obfuscator/estraverse';
import * as ESTree from 'estree';

import { TObjectExpressionExtractorFactory } from '../../types/container/node-transformers/TObjectExpressionExtractorFactory';

import { IOptions } from '../../interfaces/options/IOptions';
import { IRandomGenerator } from '../../interfaces/utils/IRandomGenerator';
import { IVisitor } from '../../interfaces/node-transformers/IVisitor';

import { NodeType } from '../../enums/node/NodeType';
import { NodeTransformationStage } from '../../enums/node-transformers/NodeTransformationStage';
import { ObjectExpressionExtractor } from '../../enums/node-transformers/converting-transformers/properties-extractors/ObjectExpressionExtractor';

import { AbstractNodeTransformer } from '../AbstractNodeTransformer';
import { NodeGuards } from '../../node/NodeGuards';
import { NodeStatementUtils } from '../../node/NodeStatementUtils';

@injectFromBase()
@injectable()
export class ObjectExpressionKeysTransformer extends AbstractNodeTransformer {
    /**
     * @type {string}
     */
    private static readonly thisIdentifierName: string = 'this';

    /**
     * @type {ObjectExpressionExtractor[]}
     */
    private static readonly objectExpressionExtractorNames: ObjectExpressionExtractor[] = [
        ObjectExpressionExtractor.ObjectExpressionToVariableDeclarationExtractor,
        ObjectExpressionExtractor.BasePropertiesExtractor
    ];

    /**
     * @type {TObjectExpressionExtractorFactory}
     */
    private readonly objectExpressionExtractorFactory: TObjectExpressionExtractorFactory;

    /**
     * @param {TObjectExpressionExtractorFactory} objectExpressionExtractorFactory
     * @param {IRandomGenerator} randomGenerator
     * @param {IOptions} options
     */
    public constructor(
        @inject(ServiceIdentifiers.Factory__IObjectExpressionExtractor)
        objectExpressionExtractorFactory: TObjectExpressionExtractorFactory,
        @inject(ServiceIdentifiers.IRandomGenerator) randomGenerator: IRandomGenerator,
        @inject(ServiceIdentifiers.IOptions) options: IOptions
    ) {
        super(randomGenerator, options);

        this.objectExpressionExtractorFactory = objectExpressionExtractorFactory;
    }

    /**
     * Combined prohibition check result
     */
    private static checkProhibitedPatterns(
        objectExpressionNode: ESTree.ObjectExpression,
        objectExpressionHostNode: ESTree.Node
    ): { hasReferencedIdentifier: boolean; hasCallExpression: boolean } {
        const identifierNamesSet: Set<string> = new Set();

        let hasReferencedIdentifier: boolean = false;
        let hasCallExpression: boolean = false;
        let isInsideObjectExpression: boolean = false;

        estraverse.traverse(objectExpressionHostNode, {
            // eslint-disable-next-line complexity
            enter: (node: ESTree.Node): void | estraverse.VisitorOption => {
                if (node === objectExpressionNode) {
                    isInsideObjectExpression = true;
                }

                if (isInsideObjectExpression && !hasCallExpression) {
                    if (NodeGuards.isCallExpressionNode(node) || NodeGuards.isNewExpressionNode(node)) {
                        hasCallExpression = true;
                    }
                }

                if (NodeGuards.isIdentifierNode(node) || NodeGuards.isThisExpressionNode(node)) {
                    const identifierName: string = NodeGuards.isIdentifierNode(node)
                        ? node.name
                        : ObjectExpressionKeysTransformer.thisIdentifierName;

                    if (!isInsideObjectExpression) {
                        identifierNamesSet.add(identifierName);
                    } else if (identifierNamesSet.has(identifierName)) {
                        hasReferencedIdentifier = true;
                    }
                }

                if (hasReferencedIdentifier && hasCallExpression) {
                    return estraverse.VisitorOption.Break;
                }
            },
            leave: (node: ESTree.Node): void | estraverse.VisitorOption => {
                if (node === objectExpressionNode) {
                    isInsideObjectExpression = false;
                    if (hasReferencedIdentifier || hasCallExpression) {
                        return estraverse.VisitorOption.Break;
                    }
                }
            }
        });

        return { hasReferencedIdentifier, hasCallExpression };
    }

    /**
     * @param {ObjectExpression} objectExpressionNode
     * @param {Statement} objectExpressionHostStatement
     * @returns {boolean}
     */
    private static isProhibitedObjectExpressionNode(
        objectExpressionNode: ESTree.ObjectExpression,
        objectExpressionHostStatement: ESTree.Statement
    ): boolean {
        if (
            ObjectExpressionKeysTransformer.isSwitchCaseTestNode(objectExpressionHostStatement) ||
            ObjectExpressionKeysTransformer.isProhibitedEvaluationBoundary(
                objectExpressionNode,
                objectExpressionHostStatement
            ) ||
            ObjectExpressionKeysTransformer.isProhibitedSequenceExpression(objectExpressionNode) ||
            ObjectExpressionKeysTransformer.isProhibitedLoopBody(objectExpressionNode) ||
            ObjectExpressionKeysTransformer.isProhibitedSideEffect(objectExpressionNode) ||
            ObjectExpressionKeysTransformer.isProhibitedConditionalEvaluation(
                objectExpressionNode,
                objectExpressionHostStatement
            )
        ) {
            return true;
        }

        const { hasReferencedIdentifier, hasCallExpression } = ObjectExpressionKeysTransformer.checkProhibitedPatterns(
            objectExpressionNode,
            objectExpressionHostStatement
        );

        return hasReferencedIdentifier || hasCallExpression;
    }

    /**
     * Extraction of nested objects changes the evaluation order of property values
     *
     * @param {ObjectExpression} objectExpressionNode
     * @returns {boolean}
     */
    private static isProhibitedSideEffect(objectExpressionNode: ESTree.ObjectExpression): boolean {
        let hasSideEffect: boolean = false;

        estraverse.traverse(objectExpressionNode, {
            enter: (node: ESTree.Node): void | estraverse.VisitorOption => {
                if (NodeGuards.isFunctionNode(node)) {
                    return estraverse.VisitorOption.Skip;
                }

                if (
                    node.type === NodeType.UpdateExpression ||
                    NodeGuards.isAssignmentExpressionNode(node) ||
                    NodeGuards.isTaggedTemplateExpressionNode(node) ||
                    NodeGuards.isAwaitExpressionNode(node) ||
                    NodeGuards.isYieldExpressionNode(node)
                ) {
                    hasSideEffect = true;

                    return estraverse.VisitorOption.Break;
                }
            }
        });

        return hasSideEffect;
    }

    /**
     * @param {ObjectExpression} objectExpressionNode
     * @returns {boolean}
     */
    private static isProhibitedLoopBody(objectExpressionNode: ESTree.ObjectExpression): boolean {
        let currentNode: ESTree.Node | undefined = objectExpressionNode;

        while (currentNode) {
            const parentNode: ESTree.Node | undefined = currentNode.parentNode;

            if (!parentNode || parentNode === currentNode) {
                break;
            }

            const isNonBlockLoopBody: boolean =
                NodeGuards.isLoopStatementNode(parentNode) &&
                parentNode.body === currentNode &&
                !NodeGuards.isBlockStatementNode(currentNode);

            if (isNonBlockLoopBody || ObjectExpressionKeysTransformer.isLoopHeaderNode(currentNode, parentNode)) {
                return true;
            }

            if (NodeGuards.isFunctionNode(parentNode) || NodeGuards.isProgramNode(parentNode)) {
                break;
            }

            currentNode = parentNode;
        }

        return false;
    }

    /**
     * Test and update expressions of loops are evaluated on each iteration
     *
     * @param {Node} node
     * @param {Node} parentNode
     * @returns {boolean}
     */
    private static isLoopHeaderNode(node: ESTree.Node, parentNode: ESTree.Node): boolean {
        if (NodeGuards.isForStatementNode(parentNode)) {
            return parentNode.test === node || parentNode.update === node;
        }

        return (
            (NodeGuards.isWhileStatementNode(parentNode) || NodeGuards.isDoWhileStatementNode(parentNode)) &&
            parentNode.test === node
        );
    }

    /**
     * Test expression of a switch case is not a statement of that case and is evaluated before its statements
     *
     * @param {Node} node
     * @returns {boolean}
     */
    private static isSwitchCaseTestNode(node: ESTree.Node): boolean {
        const parentNode: ESTree.Node | undefined = node.parentNode;

        return !!parentNode && NodeGuards.isSwitchCaseNode(parentNode) && parentNode.test === node;
    }

    /**
     * Extracted object is always evaluated, so an object that is evaluated only under some condition
     * can be extracted only when evaluation of its values is not able to throw or to have side effects
     *
     * @param {ObjectExpression} objectExpressionNode
     * @param {Statement} objectExpressionHostStatement
     * @returns {boolean}
     */
    private static isProhibitedConditionalEvaluation(
        objectExpressionNode: ESTree.ObjectExpression,
        objectExpressionHostStatement: ESTree.Statement
    ): boolean {
        let currentNode: ESTree.Node = objectExpressionNode;

        while (currentNode !== objectExpressionHostStatement && currentNode.parentNode) {
            if (ObjectExpressionKeysTransformer.isConditionallyEvaluatedNode(currentNode, currentNode.parentNode)) {
                return !ObjectExpressionKeysTransformer.isStaticNode(objectExpressionNode);
            }

            currentNode = currentNode.parentNode;
        }

        return false;
    }

    /**
     * @param {Node} node
     * @param {Node} parentNode
     * @returns {boolean}
     */
    private static isConditionallyEvaluatedNode(node: ESTree.Node, parentNode: ESTree.Node): boolean {
        if (NodeGuards.isConditionalExpressionNode(parentNode) || NodeGuards.isIfStatementNode(parentNode)) {
            return parentNode.test !== node;
        }

        if (NodeGuards.isLogicalExpressionNode(parentNode) || NodeGuards.isAssignmentPatternNode(parentNode)) {
            return parentNode.right === node;
        }

        if (NodeGuards.isAssignmentExpressionNode(parentNode)) {
            return ['&&=', '||=', '??='].includes(parentNode.operator);
        }

        return NodeGuards.isChainExpressionNode(parentNode);
    }

    /**
     * @param {Node} node
     * @returns {boolean}
     */
    private static isStaticNode(node: ESTree.Node): boolean {
        let isStaticNode: boolean = true;

        estraverse.traverse(node, {
            enter: (childNode: ESTree.Node, parentNode: ESTree.Node | null): estraverse.VisitorOption | void => {
                if (NodeGuards.isFunctionNode(childNode)) {
                    return estraverse.VisitorOption.Skip;
                }

                const isPropertyKey: boolean =
                    !!parentNode &&
                    NodeGuards.isPropertyNode(parentNode) &&
                    parentNode.key === childNode &&
                    !parentNode.computed;

                if (
                    !isPropertyKey &&
                    !NodeGuards.isObjectExpressionNode(childNode) &&
                    !NodeGuards.isPropertyNode(childNode) &&
                    !NodeGuards.isLiteralNode(childNode) &&
                    childNode.type !== NodeType.ArrayExpression
                ) {
                    isStaticNode = false;

                    return estraverse.VisitorOption.Break;
                }
            }
        });

        return isStaticNode;
    }

    /**
     * @param {ObjectExpression} objectExpressionNode
     * @param {Statement} objectExpressionHostStatement
     * @returns {boolean}
     */
    private static isProhibitedEvaluationBoundary(
        objectExpressionNode: ESTree.ObjectExpression,
        objectExpressionHostStatement: ESTree.Statement
    ): boolean {
        let currentNode: ESTree.Node | undefined = objectExpressionNode.parentNode;

        while (currentNode) {
            if (NodeGuards.isFunctionNode(currentNode) || NodeGuards.isPropertyDefinitionNode(currentNode)) {
                return true;
            }

            if (currentNode === objectExpressionHostStatement) {
                break;
            }

            currentNode = currentNode.parentNode;
        }

        return false;
    }

    /**
     * @param {ObjectExpression} objectExpressionNode
     * @returns {boolean}
     */
    private static isProhibitedSequenceExpression(objectExpressionNode: ESTree.ObjectExpression): boolean {
        const parentNode: ESTree.Node | undefined = objectExpressionNode.parentNode;

        if (!parentNode) {
            return false;
        }

        // Case 1: object is a direct child of a sequence expression
        // e.g. `return aux(ys), { min }`
        if (NodeGuards.isSequenceExpressionNode(parentNode)) {
            const index: number = parentNode.expressions.indexOf(objectExpressionNode);

            return index > 0;
        }

        // Case 2: object is nested inside a sequence expression via assignment/etc
        // e.g. `super(), this.state = { foo: 1 }`
        // Walk up to find if we're inside a sequence expression at a non-first position
        let currentNode: ESTree.Node = parentNode;

        while (currentNode.parentNode) {
            const currentParent: ESTree.Node = currentNode.parentNode;

            if (NodeGuards.isSequenceExpressionNode(currentParent)) {
                const index: number = currentParent.expressions.indexOf(<ESTree.Expression>currentNode);

                if (index > 0) {
                    // Only prohibit if earlier expressions contain calls (side effects)
                    return currentParent.expressions.slice(0, index).some(
                        (expr: ESTree.Expression) => {
                            let hasCall: boolean = false;

                            estraverse.traverse(expr, {
                                enter: (node: ESTree.Node) => {
                                    if (
                                        NodeGuards.isCallExpressionNode(node) ||
                                        NodeGuards.isNewExpressionNode(node)
                                    ) {
                                        hasCall = true;

                                        return estraverse.VisitorOption.Break;
                                    }
                                }
                            });

                            return hasCall;
                        }
                    );
                }

                return false;
            }

            if (
                NodeGuards.isFunctionNode(currentParent) ||
                NodeGuards.isProgramNode(currentParent) ||
                NodeGuards.isBlockStatementNode(currentParent)
            ) {
                break;
            }

            currentNode = currentParent;
        }

        return false;
    }

    /**
     * @param {NodeTransformationStage} nodeTransformationStage
     * @returns {IVisitor | null}
     */
    public getVisitor(nodeTransformationStage: NodeTransformationStage): IVisitor | null {
        if (!this.options.transformObjectKeys) {
            return null;
        }

        switch (nodeTransformationStage) {
            case NodeTransformationStage.Converting:
                return {
                    leave: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node | undefined => {
                        if (parentNode && NodeGuards.isObjectExpressionNode(node)) {
                            return this.transformNode(node, parentNode);
                        }
                    }
                };

            default:
                return null;
        }
    }

    /**
     * replaces:
     *     var object = {
     *          foo: 1,
     *          bar: 2
     *     };
     *
     * on:
     *     var _0xabc123 = {};
     *     _0xabc123['foo'] = 1;
     *     _0xabc123['bar'] = 2;
     *     var object = _0xabc123;
     *
     * @param {ObjectExpression} objectExpressionNode
     * @param {Node} parentNode
     * @returns {NodeGuards}
     */
    public transformNode(objectExpressionNode: ESTree.ObjectExpression, parentNode: ESTree.Node): ESTree.Node {
        if (!objectExpressionNode.properties.length) {
            return objectExpressionNode;
        }

        const hostStatement: ESTree.Statement = NodeStatementUtils.getRootStatementOfNode(objectExpressionNode);

        if (
            ObjectExpressionKeysTransformer.isProhibitedObjectExpressionNode(objectExpressionNode, hostStatement)
        ) {
            return objectExpressionNode;
        }

        return this.applyObjectExpressionKeysExtractorsRecursive(objectExpressionNode, hostStatement, 0);
    }

    /**
     * @param {ObjectExpression} objectExpressionNode
     * @param {Statement} hostStatement
     * @param {number} extractorIndex
     * @returns {Node}
     */
    private applyObjectExpressionKeysExtractorsRecursive(
        objectExpressionNode: ESTree.ObjectExpression,
        hostStatement: ESTree.Statement,
        extractorIndex: number
    ): ESTree.Node {
        const objectExpressionExtractorNames = ObjectExpressionKeysTransformer.objectExpressionExtractorNames;

        if (extractorIndex >= objectExpressionExtractorNames.length) {
            return objectExpressionNode;
        }

        const objectExpressionExtractor: ObjectExpressionExtractor = objectExpressionExtractorNames[extractorIndex];

        const {
            nodeToReplace,
            objectExpressionHostStatement: newObjectExpressionHostStatement,
            objectExpressionNode: newObjectExpressionNode
        } = this.objectExpressionExtractorFactory(objectExpressionExtractor).extract(
            objectExpressionNode,
            hostStatement
        );

        this.applyObjectExpressionKeysExtractorsRecursive(
            newObjectExpressionNode,
            newObjectExpressionHostStatement,
            extractorIndex + 1
        );

        return nodeToReplace;
    }
}
