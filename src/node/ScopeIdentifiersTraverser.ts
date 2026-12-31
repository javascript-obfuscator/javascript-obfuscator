import { inject, injectable } from 'inversify';
import { ServiceIdentifiers } from '../container/ServiceIdentifiers';

import * as eslintScope from 'eslint-scope';
import * as ESTree from 'estree';

import { TNodeWithLexicalScope } from '../types/node/TNodeWithLexicalScope';
import { TScopeIdentifiersTraverserCallback } from '../types/node/TScopeIdentifiersTraverserCallback';

import { IScopeAnalyzer } from '../interfaces/analyzers/scope-analyzer/IScopeAnalyzer';
import { IScopeIdentifiersTraverser } from '../interfaces/node/IScopeIdentifiersTraverser';
import { IScopeIdentifiersTraverserCallbackData } from '../interfaces/node/IScopeIdentifiersTraverserCallbackData';
import { IScopeThroughIdentifiersTraverserCallbackData } from '../interfaces/node/IScopeThroughIdentifiersTraverserCallbackData';

import { NodeGuards } from './NodeGuards';

/**
 * Scope traverser
 */
@injectable()
export class ScopeIdentifiersTraverser implements IScopeIdentifiersTraverser {
    /**
     * @type {string}
     */
    private static readonly argumentsVariableName: string = 'arguments';

    /**
     * @type {string[]}
     */
    private static readonly globalScopeNames: string[] = ['global', 'module'];

    /**
     * @type {string[]}
     */
    private static readonly exportDeclarationTypes: string[] = [
        'ExportAllDeclaration',
        'ExportDefaultDeclaration',
        'ExportNamedDeclaration'
    ];

    /**
     * @type {IScopeAnalyzer}
     */
    private readonly scopeAnalyzer: IScopeAnalyzer;

    /**
     * @param {IScopeAnalyzer} scopeAnalyzer
     */
    public constructor(@inject(ServiceIdentifiers.IScopeAnalyzer) scopeAnalyzer: IScopeAnalyzer) {
        this.scopeAnalyzer = scopeAnalyzer;
    }

    /**
     * @param {Program} programNode
     * @param {TScopeIdentifiersTraverserCallback<IScopeIdentifiersTraverserCallbackData>} callback
     */
    public traverseScopeIdentifiers(
        programNode: ESTree.Program,
        callback: TScopeIdentifiersTraverserCallback<IScopeIdentifiersTraverserCallbackData>,
        analyzeScope: boolean = true
    ): void {
        const globalScope: eslintScope.Scope = this.acquireGlobalScope(programNode, analyzeScope);

        this.traverseScopeIdentifiersRecursive(globalScope, globalScope, callback);
    }

    /**
     * @param {Program} programNode
     * @param {TScopeIdentifiersTraverserCallback<IScopeThroughIdentifiersTraverserCallbackData>} callback
     */
    public traverseScopeThroughIdentifiers(
        programNode: ESTree.Program,
        callback: TScopeIdentifiersTraverserCallback<IScopeThroughIdentifiersTraverserCallbackData>,
        analyzeScope: boolean = true
    ): void {
        const globalScope: eslintScope.Scope = this.acquireGlobalScope(programNode, analyzeScope);

        this.traverseScopeThroughIdentifiersRecursive(globalScope, globalScope, callback);
    }

    /**
     * @param {Scope} rootScope
     * @param {Scope} currentScope
     * @param {TScopeIdentifiersTraverserCallback<IScopeIdentifiersTraverserCallbackData>} callback
     */
    private traverseScopeIdentifiersRecursive(
        rootScope: eslintScope.Scope,
        currentScope: eslintScope.Scope,
        callback: TScopeIdentifiersTraverserCallback<IScopeIdentifiersTraverserCallbackData>
    ): void {
        const variableScope: eslintScope.Scope = currentScope.variableScope;
        const variableLexicalScopeNode: TNodeWithLexicalScope | null = NodeGuards.isNodeWithBlockLexicalScope(
            variableScope.block
        )
            ? variableScope.block
            : null;
        const isGlobalDeclaration: boolean = ScopeIdentifiersTraverser.globalScopeNames.includes(variableScope.type);
        const isGlobalScopeVariable: boolean = currentScope.type === 'global' && !this.isModuleScope(currentScope);

        if (variableLexicalScopeNode) {
            for (const variable of currentScope.variables) {
                if (variable.name === ScopeIdentifiersTraverser.argumentsVariableName) {
                    continue;
                }

                const isBubblingDeclaration: boolean = variable.identifiers.some((identifier: ESTree.Identifier) =>
                    this.isShorthandPropertyIdentifierNode(identifier)
                );

                callback({
                    isGlobalDeclaration,
                    isBubblingDeclaration,
                    isGlobalScopeVariable,
                    rootScope,
                    variable,
                    variableScope,
                    variableLexicalScopeNode
                });
            }
        }

        for (const childScope of currentScope.childScopes) {
            this.traverseScopeIdentifiersRecursive(rootScope, childScope, callback);
        }
    }

    /**
     * @param {Scope} rootScope
     * @param {Scope} currentScope
     * @param {TScopeIdentifiersTraverserCallback<IScopeThroughIdentifiersTraverserCallbackData>} callback
     */
    private traverseScopeThroughIdentifiersRecursive(
        rootScope: eslintScope.Scope,
        currentScope: eslintScope.Scope,
        callback: TScopeIdentifiersTraverserCallback<IScopeThroughIdentifiersTraverserCallbackData>
    ): void {
        const variableScope: eslintScope.Scope = currentScope.variableScope;
        const variableLexicalScopeNode: TNodeWithLexicalScope | null = NodeGuards.isNodeWithBlockLexicalScope(
            variableScope.block
        )
            ? variableScope.block
            : null;
        const isGlobalDeclaration: boolean = ScopeIdentifiersTraverser.globalScopeNames.includes(variableScope.type);

        if (variableLexicalScopeNode) {
            for (const reference of currentScope.through) {
                callback({
                    isGlobalDeclaration,
                    reference,
                    variableLexicalScopeNode
                });
            }
        }

        for (const childScope of currentScope.childScopes) {
            this.traverseScopeThroughIdentifiersRecursive(rootScope, childScope, callback);
        }
    }

    /**
     * Module without imports is analyzed as a script, so its top level scope is `global` too
     *
     * @param {Scope} globalScope
     * @returns {boolean}
     */
    private isModuleScope(globalScope: eslintScope.Scope): boolean {
        return (
            NodeGuards.isProgramNode(globalScope.block) &&
            globalScope.block.body.some((node: ESTree.Node) =>
                ScopeIdentifiersTraverser.exportDeclarationTypes.includes(node.type)
            )
        );
    }

    /**
     * Identifier of the `{ foo }` or `{ foo = 1 }` property
     *
     * @param {Identifier} identifierNode
     * @returns {boolean}
     */
    private isShorthandPropertyIdentifierNode(identifierNode: ESTree.Identifier): boolean {
        const parentNode: ESTree.Node | undefined = identifierNode.parentNode;
        const propertyNode: ESTree.Node | undefined =
            parentNode && NodeGuards.isAssignmentPatternNode(parentNode) ? parentNode.parentNode : parentNode;

        return !!propertyNode && NodeGuards.isPropertyNode(propertyNode) && propertyNode.shorthand;
    }

    /**
     * @param {Program} programNode
     * @param {boolean} analyzeScope
     * @returns {Scope}
     */
    private acquireGlobalScope(programNode: ESTree.Program, analyzeScope: boolean): eslintScope.Scope {
        if (analyzeScope || !this.scopeAnalyzer.isAnalyzed(programNode)) {
            this.scopeAnalyzer.analyze(programNode);
        }

        return this.scopeAnalyzer.acquireScope(programNode);
    }
}
