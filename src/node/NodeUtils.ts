import * as escodegen from '@javascript-obfuscator/escodegen';
import * as estraverse from '@javascript-obfuscator/estraverse';
import * as ESTree from 'estree';

import { ecmaVersion } from '../constants/EcmaVersion';

import { ASTParserFacade } from '../ASTParserFacade';
import { NodeFactory } from './NodeFactory';
import { NodeGuards } from './NodeGuards';
import { NodeMetadata } from './NodeMetadata';

export class NodeUtils {
    /**
     * @param {ESTree.Literal} literalNode
     * @returns {ESTree.Literal}
     */
    public static addXVerbatimPropertyTo(literalNode: ESTree.Literal): ESTree.Literal {
        literalNode['x-verbatim-property'] = {
            content: literalNode.raw,
            precedence: escodegen.Precedence.Primary
        };

        return literalNode;
    }

    /**
     * @param {T} astTree
     * @returns {T}
     */
    public static clone<T extends ESTree.Node = ESTree.Node>(astTree: T): T {
        return NodeUtils.parentizeAst(NodeUtils.cloneRecursive(astTree));
    }

    /**
     * @param {string} code
     * @returns {ESTree.Statement[]}
     */
    public static convertCodeToStructure(code: string): ESTree.Statement[] {
        const structure: ESTree.Program = ASTParserFacade.parse(code, {
            ecmaVersion,
            sourceType: 'script'
        });

        estraverse.replace(structure, {
            enter: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node => {
                NodeUtils.parentizeNode(node, parentNode);

                if (NodeGuards.isLiteralNode(node)) {
                    NodeUtils.addXVerbatimPropertyTo(node);
                }

                NodeMetadata.set(node, { ignoredNode: false });

                return node;
            }
        });

        return <ESTree.Statement[]>structure.body;
    }

    /**
     * Converts nodes that `escodegen` prints incorrectly:
     *  - it prints only the `source` of a dynamic import, so imports with options are converted
     *    to a call expression that prints both arguments
     *  - it prints only the `name` of import and export specifiers, so string names are converted to identifiers
     *
     * @param {T} astTree
     * @returns {T}
     */
    public static convertNodesForCodeGeneration<T extends ESTree.Node = ESTree.Node>(astTree: T): T {
        return <T>estraverse.replace(astTree, {
            leave: (node: ESTree.Node, parentNode: ESTree.Node | null): ESTree.Node => {
                if (NodeGuards.isImportExpressionNode(node) && node.options) {
                    return {
                        ...node,
                        ...NodeFactory.callExpressionNode(NodeFactory.identifierNode('import'), [
                            node.source,
                            node.options
                        ])
                    };
                }

                if (
                    parentNode &&
                    (NodeGuards.isImportSpecifierNode(parentNode) || NodeGuards.isExportSpecifierNode(parentNode)) &&
                    NodeGuards.isLiteralNode(node) &&
                    node.raw
                ) {
                    return {
                        ...node,
                        ...NodeFactory.identifierNode(node.raw)
                    };
                }

                return node;
            }
        });
    }

    /**
     * Shorthand properties are expanded before identifiers are renamed, but nodes inside ignored code are skipped.
     * After renaming, `{ foo }` inside ignored code should become `{ foo: _0xabc123 }`
     *
     * @param {Identifier} identifierNode
     */
    public static expandShorthandPropertyOfRenamedIdentifier(identifierNode: ESTree.Identifier): void {
        const parentNode: ESTree.Node | undefined = identifierNode.parentNode;
        const propertyNode: ESTree.Node | undefined =
            parentNode && NodeGuards.isAssignmentPatternNode(parentNode) && parentNode.left === identifierNode
                ? parentNode.parentNode
                : parentNode;

        if (
            propertyNode &&
            NodeGuards.isPropertyNode(propertyNode) &&
            propertyNode.shorthand &&
            NodeGuards.isIdentifierNode(propertyNode.key) &&
            propertyNode.key.name !== identifierNode.name
        ) {
            NodeUtils.expandShorthandProperty(propertyNode);
        }
    }

    /**
     * `{ __proto__ }` creates a property, but `{ __proto__: __proto__ }` sets the prototype of the object.
     * So this key becomes a computed one: `{ ['__proto__']: __proto__ }`
     *
     * @param {Property} propertyNode
     */
    public static expandShorthandProperty(propertyNode: ESTree.Property): void {
        propertyNode.shorthand = false;

        if (NodeGuards.isIdentifierNode(propertyNode.key) && propertyNode.key.name === '__proto__') {
            propertyNode.key = NodeFactory.literalNode(propertyNode.key.name);
            propertyNode.computed = true;
            NodeUtils.parentizeNode(propertyNode.key, propertyNode);
        }
    }

    /**
     * @param {NodeGuards[]} structure
     * @returns {string}
     */
    public static convertStructureToCode(structure: ESTree.Node[]): string {
        return structure.reduce((code: string, node: ESTree.Node) => {
            return (
                code +
                escodegen.generate(NodeUtils.convertNodesForCodeGeneration(node), {
                    verbatim: 'x-verbatim-property',
                    sourceMapWithCode: true
                }).code
            );
        }, '');
    }

    /**
     * @param {UnaryExpression} unaryExpressionNode
     * @returns {NodeGuards}
     */
    public static getUnaryExpressionArgumentNode(unaryExpressionNode: ESTree.UnaryExpression): ESTree.Node {
        if (NodeGuards.isUnaryExpressionNode(unaryExpressionNode.argument)) {
            return NodeUtils.getUnaryExpressionArgumentNode(unaryExpressionNode.argument);
        }

        return unaryExpressionNode.argument;
    }

    /**
     * @param {T} astTree
     * @returns {T}
     */
    public static parentizeAst<T extends ESTree.Node = ESTree.Node>(astTree: T): T {
        const parentNode: ESTree.Node | null = astTree.parentNode ?? null;

        estraverse.replace(astTree, {
            enter: NodeUtils.parentizeNode
        });

        if (parentNode) {
            astTree.parentNode = parentNode;
        }

        return astTree;
    }

    /**
     * @param {T} node
     * @param {Node} parentNode
     * @returns {T}
     */
    public static parentizeNode<T extends ESTree.Node = ESTree.Node>(node: T, parentNode: ESTree.Node | null): T {
        node.parentNode = parentNode ?? node;

        return node;
    }

    /**
     * @param {T} node
     * @returns {T}
     */
    private static cloneRecursive<T>(node: NonNullable<T>): T {
        if (node === null) {
            return node;
        }

        // Handle primitives directly - don't try to clone them as objects
        if (typeof node !== 'object') {
            return node;
        }

        const copy: Partial<T> = {};
        const nodeKeys: (keyof T)[] = <(keyof T)[]>Object.keys(node);

        nodeKeys.forEach((property: keyof T) => {
            if (property === 'parentNode') {
                return;
            }

            const value: T[keyof T] | T[keyof T][] | null = node[property] ?? null;

            let clonedValue: T[keyof T] | T[keyof T][] | null;

            if (value === null || value instanceof RegExp) {
                clonedValue = value;
            } else if (value instanceof Array) {
                clonedValue = value.map(NodeUtils.cloneRecursive);
            } else if (typeof value === 'object') {
                clonedValue = NodeUtils.cloneRecursive(value);
            } else {
                clonedValue = value;
            }

            copy[property] = <T[keyof T]>clonedValue;
        });

        return <T>copy;
    }
}
