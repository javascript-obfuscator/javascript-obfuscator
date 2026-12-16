import { assert } from 'chai';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../../../helpers/readFileAsString';

import { JavaScriptObfuscator } from '../../../../../../src/JavaScriptObfuscatorFacade';

describe('CallExpressionControlFlowReplacer', function () {
    this.timeout(100000);

    describe('replace', () => {
        const variableMatch: string = '_0x([a-f0-9]){4,6}';

        describe('Variant #1 - single call expression', () => {
            const controlFlowStorageCallRegExp: RegExp = new RegExp(
                `var ${variableMatch} *= *${variableMatch}\\['\\w{5}'\\]\\(${variableMatch}, *0x1, *0x2\\);`
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/input-1.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it('should replace call expression node with call to control flow storage node', () => {
                assert.match(obfuscatedCode, controlFlowStorageCallRegExp);
            });
        });

        describe('Variant #2 - multiple call expressions with threshold = 1', () => {
            const expectedMatchErrorsCount: number = 0;
            const expectedChance: number = 0.5;

            const samplesCount: number = 1000;
            const delta: number = 0.1;

            const controlFlowStorageCallRegExp1: RegExp = new RegExp(
                `var _0x(?:[a-f0-9]){4,6} *= *(${variableMatch}\\['\\w{5}'\\])\\(${variableMatch}, *0x1, *0x2\\);`
            );
            const controlFlowStorageCallRegExp2: RegExp = new RegExp(
                `var _0x(?:[a-f0-9]){4,6} *= *(${variableMatch}\\['\\w{5}'\\])\\(${variableMatch}, *0x2, *0x3\\);`
            );

            let matchErrorsCount: number = 0,
                usingExistingIdentifierChance: number;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/input-2.js');

                let obfuscatedCode: string,
                    firstMatchArray: RegExpMatchArray | null,
                    secondMatchArray: RegExpMatchArray | null,
                    firstMatch: string | undefined,
                    secondMatch: string | undefined,
                    equalsValue: number = 0;

                for (let i = 0; i < samplesCount; i++) {
                    obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        controlFlowFlattening: true,
                        controlFlowFlatteningThreshold: 1
                    }).getObfuscatedCode();

                    firstMatchArray = obfuscatedCode.match(controlFlowStorageCallRegExp1);
                    secondMatchArray = obfuscatedCode.match(controlFlowStorageCallRegExp2);

                    if (!firstMatchArray || !secondMatchArray) {
                        matchErrorsCount++;

                        continue;
                    }

                    firstMatch = firstMatchArray ? firstMatchArray[1] : undefined;
                    secondMatch = secondMatchArray ? secondMatchArray[1] : undefined;

                    if (firstMatch === secondMatch) {
                        equalsValue++;
                    }
                }

                usingExistingIdentifierChance = equalsValue / samplesCount;
            });

            it('should replace call expression node by call to control flow storage node', () => {
                assert.equal(matchErrorsCount, expectedMatchErrorsCount);
            });

            it('should use existing identifier for control flow storage with expected chance', () => {
                assert.closeTo(usingExistingIdentifierChance, expectedChance, delta);
            });
        });

        describe('Variant #3 - call expression callee is member expression node', () => {
            const regExp: RegExp = new RegExp(`var ${variableMatch} *= *${variableMatch}\\['sum'\\]\\(0x1, *0x2\\);`);

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/input-3.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it("shouldn't replace call expression node with call to control flow storage node", () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #4 - rest as start call argument', () => {
            const controlFlowStorageCallRegExp: RegExp = new RegExp(
                `${variableMatch}\\['\\w{5}']\\(${variableMatch}, *\\.\\.\\.${variableMatch}, *${variableMatch}\\);`
            );
            const controlFlowStorageNodeRegExp: RegExp = new RegExp(
                `` +
                    `'\\w{5}' *: *function *\\(${variableMatch}, *\.\.\.${variableMatch}\\) *\\{` +
                    `return *${variableMatch}\\(\.\.\.${variableMatch}\\);` +
                    `\\}` +
                    ``
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/rest-as-start-call-argument.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it('should replace call expression node with call to control flow storage node', () => {
                assert.match(obfuscatedCode, controlFlowStorageCallRegExp);
            });

            it('should keep rest parameter and rest call argument, but remove all function parameters after rest parameter', () => {
                assert.match(obfuscatedCode, controlFlowStorageNodeRegExp);
            });
        });

        describe('Variant #5 - rest as middle call argument', () => {
            const controlFlowStorageCallRegExp: RegExp = new RegExp(
                `${variableMatch}\\['\\w{5}']\\(${variableMatch}, *${variableMatch}, *\\.\\.\\.${variableMatch}, *${variableMatch}\\);`
            );
            const controlFlowStorageNodeRegExp: RegExp = new RegExp(
                `` +
                    `'\\w{5}' *: *function *\\(${variableMatch}, *${variableMatch}, *\.\.\.${variableMatch}\\) *\\{` +
                    `return *${variableMatch}\\(${variableMatch}, *\.\.\.${variableMatch}\\);` +
                    `\\}` +
                    ``
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/rest-as-middle-call-argument.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it('should replace call expression node with call to control flow storage node', () => {
                assert.match(obfuscatedCode, controlFlowStorageCallRegExp);
            });

            it('should keep rest parameter and rest call argument, but remove all function parameters after rest parameter', () => {
                assert.match(obfuscatedCode, controlFlowStorageNodeRegExp);
            });
        });

        describe('Variant #6 - rest as last call argument', () => {
            const controlFlowStorageCallRegExp: RegExp = new RegExp(
                `${variableMatch}\\['\\w{5}']\\(${variableMatch}, *${variableMatch}, *\\.\\.\\.${variableMatch}\\);`
            );
            const controlFlowStorageNodeRegExp: RegExp = new RegExp(
                `` +
                    `'\\w{5}' *: *function *\\(${variableMatch}, *${variableMatch}, *\.\.\.${variableMatch}\\) *\\{` +
                    `return *${variableMatch}\\(${variableMatch}, *\.\.\.${variableMatch}\\);` +
                    `\\}` +
                    ``
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/rest-as-last-call-argument.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it('should replace call expression node with call to control flow storage node', () => {
                assert.match(obfuscatedCode, controlFlowStorageCallRegExp);
            });

            it('should keep rest parameter and rest call argument inside control flow storage node function', () => {
                assert.match(obfuscatedCode, controlFlowStorageNodeRegExp);
            });
        });

        describe('Variant #7 - keep optional chaining operator', () => {
            const controlFlowStorageCallRegExp: RegExp = new RegExp(
                `${variableMatch}\\['\\w{5}']\\(${variableMatch}, *0x1, *0x2\\);`
            );
            const controlFlowStorageNodeRegExp: RegExp = new RegExp(
                `` +
                    `'\\w{5}' *: *function *\\(${variableMatch}, *${variableMatch}, *${variableMatch}\\) *\\{` +
                    `return *${variableMatch}\\?\\.\\(${variableMatch}, *${variableMatch}\\);` +
                    `\\}` +
                    ``
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/optional-chaining-call.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    controlFlowFlattening: true,
                    controlFlowFlatteningThreshold: 1
                }).getObfuscatedCode();
            });

            it('should replace call expression node with call to control flow storage node', () => {
                assert.match(obfuscatedCode, controlFlowStorageCallRegExp);
            });

            it('should wrap call expression into chain expression', () => {
                assert.match(obfuscatedCode, controlFlowStorageNodeRegExp);
            });
        });

        describe('Variant #8 - optional `?.()` call must not reuse a non-optional wrapper (issue #1408)', () => {
            const samplesCount: number = 200;

            it('should preserve the `?.` short-circuit on every obfuscation when an optional call and a non-optional call share the same arity', () => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/issue-1408-mixed-optional-and-plain-calls.js'
                );

                for (let i = 0; i < samplesCount; i++) {
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        controlFlowFlattening: true,
                        controlFlowFlatteningThreshold: 1,
                        deadCodeInjection: true,
                        deadCodeInjectionThreshold: 1
                    }).getObfuscatedCode();

                    const result: unknown = eval(obfuscatedCode);

                    assert.strictEqual(
                        result,
                        'ok',
                        `iteration ${i}: optional ?.() call lost its short-circuit (obfuscated code threw or returned wrong value)`
                    );
                }
            });
        });

        describe('Variant #9 - spread call must not reuse a plain wrapper of the same arity (issue #1423)', () => {
            const samplesCount: number = 200;

            it('should forward every spread-expanded argument on every obfuscation when a spread call and a plain call share the same arity', () => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/issue-1423-spread-and-plain-calls.js'
                );

                for (let i = 0; i < samplesCount; i++) {
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        controlFlowFlattening: true,
                        controlFlowFlatteningThreshold: 1,
                        identifierNamesGenerator: 'mangled'
                    }).getObfuscatedCode();

                    const result: unknown = eval(obfuscatedCode);

                    assert.strictEqual(
                        result,
                        'ok',
                        `iteration ${i}: spread call reused a plain wrapper and dropped arguments (obfuscated code returned wrong value)`
                    );
                }
            });
        });

        describe('Variant #10 - optional call in the middle of a chain', () => {
            const samplesCount: number = 50;

            it('should keep the `?.` short-circuit when an optional call is followed by a member access', () => {
                const code: string = readFileAsString(
                    __dirname + '/fixtures/optional-call-in-the-middle-of-a-chain.js'
                );

                for (let i = 0; i < samplesCount; i++) {
                    const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                        ...NO_ADDITIONAL_NODES_PRESET,
                        controlFlowFlattening: true,
                        controlFlowFlatteningThreshold: 1,
                        deadCodeInjection: true,
                        deadCodeInjectionThreshold: 1
                    }).getObfuscatedCode();

                    const result: unknown = eval(obfuscatedCode);

                    assert.strictEqual(
                        result,
                        'ok',
                        `iteration ${i}: optional ?.() call in the middle of a chain lost its short-circuit`
                    );
                }
            });
        });

        it('should not evaluate arguments of a short-circuited optional call', () => {
            const code: string = `
                (function () {
                    let fn;
                    let count = 0;
                    fn?.(++count);
                    return count;
                })();
            `;
            const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                seed: 1,
                controlFlowFlattening: true,
                controlFlowFlatteningThreshold: 1
            }).getObfuscatedCode();

            assert.strictEqual(eval(obfuscatedCode), 0);
        });
    });
});
