import * as eslintScope from 'eslint-scope';

import { TNodeWithLexicalScope } from '../../types/node/TNodeWithLexicalScope';

export interface IScopeIdentifiersTraverserCallbackData {
    isGlobalDeclaration: boolean;
    isBubblingDeclaration: boolean;

    /**
     * Whether the variable is visible to other scripts. In contrast to `isGlobalDeclaration`, it's `false`
     * for variables of a module and of nested scopes on the top level, like a block or a `catch` clause
     */
    isGlobalScopeVariable: boolean;
    rootScope: eslintScope.Scope;
    variable: eslintScope.Variable;
    variableLexicalScopeNode: TNodeWithLexicalScope;
    variableScope: eslintScope.Scope;
}
