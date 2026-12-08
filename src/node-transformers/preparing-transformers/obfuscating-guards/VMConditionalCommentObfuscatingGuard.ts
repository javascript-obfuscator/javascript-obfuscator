import { inject, injectable } from 'inversify';

import * as ESTree from 'estree';
import * as estraverse from '@javascript-obfuscator/estraverse';

import { IObfuscatingGuard } from '../../../interfaces/node-transformers/preparing-transformers/obfuscating-guards/IObfuscatingGuard';
import { IOptions } from '../../../interfaces/options/IOptions';

import { ObfuscatingGuardResult } from '../../../enums/node/ObfuscatingGuardResult';

import { ServiceIdentifiers } from '../../../container/ServiceIdentifiers';

import { NodeGuards } from '../../../node/NodeGuards';

@injectable()
export class VMConditionalCommentObfuscatingGuard implements IObfuscatingGuard {
    /**
     * @type {RegExp}
     */
    private static readonly vmConditionalCommentRegExp: RegExp = new RegExp('javascript-obfuscator *: *vm');

    /**
     * @type {number | undefined}
     */
    private ignoreRangeEnd?: number;

    /**
     * @type {IOptions}
     */
    private readonly options: IOptions;

    /**
     * @param {IOptions} options
     */
    public constructor(@inject(ServiceIdentifiers.IOptions) options: IOptions) {
        this.options = options;
    }

    /**
     * @param {Comment} comment
     * @returns {boolean}
     */
    public static isVMConditionalComment(comment: ESTree.Comment): boolean {
        return VMConditionalCommentObfuscatingGuard.vmConditionalCommentRegExp.test(comment.value);
    }

    /**
     * @param {Node} programNode
     * @returns {[number, number][]}
     */
    public static collectMarkedRanges(programNode: ESTree.Node): [number, number][] {
        const markedRanges: [number, number][] = [];

        estraverse.traverse(programNode, {
            enter: (node: ESTree.Node): estraverse.VisitorOption | void => {
                if (NodeGuards.isProgramNode(node)) {
                    if (VMConditionalCommentObfuscatingGuard.hasVMLeadingComment(node)) {
                        const firstStatement: ESTree.Node | undefined = node.body[0];

                        if (
                            firstStatement &&
                            VMConditionalCommentObfuscatingGuard.containsFunctionTarget(firstStatement) &&
                            firstStatement.range
                        ) {
                            markedRanges.push(firstStatement.range);
                        }
                    }

                    return;
                }

                if (
                    VMConditionalCommentObfuscatingGuard.containsFunctionTarget(node) &&
                    VMConditionalCommentObfuscatingGuard.hasVMLeadingComment(node) &&
                    node.range
                ) {
                    markedRanges.push(node.range);

                    return estraverse.VisitorOption.Skip;
                }
            }
        });

        return markedRanges;
    }

    /**
     * @param {Node} node
     * @returns {boolean}
     */
    private static isTargetKindNode(node: ESTree.Node): boolean {
        return (
            NodeGuards.isFunctionNode(node) ||
            NodeGuards.isMethodDefinitionNode(node) ||
            (NodeGuards.isPropertyNode(node) && NodeGuards.isFunctionNode(node.value))
        );
    }

    /**
     * @param {Node} node
     * @returns {boolean}
     */
    private static containsFunctionTarget(node: ESTree.Node): boolean {
        if (VMConditionalCommentObfuscatingGuard.isTargetKindNode(node)) {
            return true;
        }

        if (NodeGuards.isVariableDeclarationNode(node)) {
            return node.declarations.some(
                (declaration: ESTree.VariableDeclarator) =>
                    !!declaration.init && NodeGuards.isFunctionNode(declaration.init)
            );
        }

        if (NodeGuards.isExportNamedDeclarationNode(node)) {
            return !!node.declaration && VMConditionalCommentObfuscatingGuard.containsFunctionTarget(node.declaration);
        }

        return false;
    }

    /**
     * @param {Node} node
     * @returns {boolean}
     */
    private static hasVMLeadingComment(node: ESTree.Node): boolean {
        if (!NodeGuards.isNodeWithComments(node)) {
            return false;
        }

        const leadingComments: ESTree.Comment[] | undefined = node.leadingComments;

        return (
            !!leadingComments &&
            leadingComments.some((comment: ESTree.Comment) =>
                VMConditionalCommentObfuscatingGuard.isVMConditionalComment(comment)
            )
        );
    }

    /**
     * @param {Node} node
     * @returns {number | undefined}
     */
    private static markedTargetRangeEnd(node: ESTree.Node): number | undefined {
        if (NodeGuards.isProgramNode(node)) {
            if (!VMConditionalCommentObfuscatingGuard.hasVMLeadingComment(node)) {
                return undefined;
            }

            const firstStatement: ESTree.Node | undefined = node.body[0];

            return firstStatement && VMConditionalCommentObfuscatingGuard.containsFunctionTarget(firstStatement)
                ? firstStatement.range?.[1]
                : undefined;
        }

        return VMConditionalCommentObfuscatingGuard.containsFunctionTarget(node) &&
            VMConditionalCommentObfuscatingGuard.hasVMLeadingComment(node)
            ? node.range?.[1]
            : undefined;
    }

    /**
     * @param {Node} node
     * @returns {ObfuscatingGuardResult}
     */
    public check(node: ESTree.Node): ObfuscatingGuardResult {
        if (this.options.vmObfuscation === true) {
            return ObfuscatingGuardResult.Transform;
        }

        const range: [number, number] | undefined = node.range;

        if (this.ignoreRangeEnd !== undefined && range && range[0] >= this.ignoreRangeEnd) {
            this.ignoreRangeEnd = undefined;
        }

        if (this.ignoreRangeEnd === undefined) {
            this.ignoreRangeEnd = VMConditionalCommentObfuscatingGuard.markedTargetRangeEnd(node);
        }

        return this.ignoreRangeEnd !== undefined ? ObfuscatingGuardResult.Ignore : ObfuscatingGuardResult.Transform;
    }
}
