import { inject, injectable, injectFromBase } from 'inversify';
import { ServiceIdentifiers } from '../../container/ServiceIdentifiers';

import * as eslintScope from 'eslint-scope';
import * as ESTree from 'estree';

import { TNodeWithLexicalScope } from '../../types/node/TNodeWithLexicalScope';

import { IOptions } from '../../interfaces/options/IOptions';
import { IRandomGenerator } from '../../interfaces/utils/IRandomGenerator';
import { IScopeIdentifiersTraverser } from '../../interfaces/node/IScopeIdentifiersTraverser';
import { IScopeThroughIdentifiersTraverserCallbackData } from '../../interfaces/node/IScopeThroughIdentifiersTraverserCallbackData';
import { IThroughIdentifierReplacer } from '../../interfaces/node-transformers/rename-identifiers-transformers/replacer/IThroughIdentifierReplacer';
import { IVisitor } from '../../interfaces/node-transformers/IVisitor';

import { NodeTransformationStage } from '../../enums/node-transformers/NodeTransformationStage';
import { NodeTransformer } from '../../enums/node-transformers/NodeTransformer';

import { AbstractNodeTransformer } from '../AbstractNodeTransformer';
import { NodeGuards } from '../../node/NodeGuards';
import { NodeUtils } from '../../node/NodeUtils';

/**
 * Renames all through identifiers
 */
@injectFromBase()
@injectable()
export class ScopeThroughIdentifiersTransformer extends AbstractNodeTransformer {
    /**
     * @type {NodeTransformer[]}
     */
    public override readonly runAfter: NodeTransformer[] = [NodeTransformer.ScopeIdentifiersTransformer];

    /**
     * @type {boolean}
     */
    public override readonly runOnProgramNodeOnly: boolean = true;

    /**
     * @type {IScopeIdentifiersTraverser}
     */
    protected readonly scopeIdentifiersTraverser: IScopeIdentifiersTraverser;

    /**
     * @type {IThroughIdentifierReplacer}
     */
    protected readonly throughIdentifierReplacer: IThroughIdentifierReplacer;

    /**
     * @param {IThroughIdentifierReplacer} throughIdentifierReplacer
     * @param {IScopeIdentifiersTraverser} scopeIdentifiersTraverser
     * @param {IRandomGenerator} randomGenerator
     * @param {IOptions} options
     */
    public constructor(
        @inject(ServiceIdentifiers.IThroughIdentifierReplacer) throughIdentifierReplacer: IThroughIdentifierReplacer,
        @inject(ServiceIdentifiers.IScopeIdentifiersTraverser) scopeIdentifiersTraverser: IScopeIdentifiersTraverser,
        @inject(ServiceIdentifiers.IRandomGenerator) randomGenerator: IRandomGenerator,
        @inject(ServiceIdentifiers.IOptions) options: IOptions
    ) {
        super(randomGenerator, options);

        this.throughIdentifierReplacer = throughIdentifierReplacer;
        this.scopeIdentifiersTraverser = scopeIdentifiersTraverser;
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
                        if (parentNode && NodeGuards.isProgramNode(node)) {
                            return this.transformNode(node);
                        }
                    }
                };

            default:
                return null;
        }
    }

    /**
     * @param {VariableDeclaration} programNode
     * @returns {NodeGuards}
     */
    public transformNode(programNode: ESTree.Program): ESTree.Node {
        this.scopeIdentifiersTraverser.traverseScopeThroughIdentifiers(
            programNode,
            (data: IScopeThroughIdentifiersTraverserCallbackData) => {
                const { reference, variableLexicalScopeNode } = data;

                this.transformScopeThroughIdentifiers(reference, variableLexicalScopeNode);
            },
            false
        );

        return programNode;
    }

    /**
     * @param {Reference} reference
     * @param {TNodeWithLexicalScope} lexicalScopeNode
     */
    protected transformScopeThroughIdentifiers(
        reference: eslintScope.Reference,
        lexicalScopeNode: TNodeWithLexicalScope
    ): void {
        if (reference.resolved) {
            return;
        }

        this.replaceIdentifierName(reference);
    }

    /**
     * @param {Variable} reference
     */
    protected replaceIdentifierName(reference: eslintScope.Reference): void {
        const identifier: ESTree.Identifier = reference.identifier;
        const newIdentifier: ESTree.Identifier = this.throughIdentifierReplacer.replace(identifier);

        // rename of identifier
        reference.identifier.name = newIdentifier.name;
        NodeUtils.expandShorthandPropertyOfRenamedIdentifier(reference.identifier);
    }
}
