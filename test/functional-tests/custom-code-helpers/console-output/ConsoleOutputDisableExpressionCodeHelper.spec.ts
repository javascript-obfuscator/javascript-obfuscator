import { assert } from 'chai';
import { createContext, runInContext } from 'vm';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../helpers/readFileAsString';

import { JavaScriptObfuscator } from '../../../../src/JavaScriptObfuscatorFacade';

describe('ConsoleOutputDisableExpressionCodeHelper', () => {
    const consoleGetterRegExp: RegExp =
        /var _0x([a-f0-9]){4,6} *= *_0x([a-f0-9]){4,6}\['console'] *= *_0x([a-f0-9]){4,6}\['console'] *\|| *{};/;

    describe('`disableConsoleOutput` option is set', () => {
        let obfuscatedCode: string;

        before(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/simple-input.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                disableConsoleOutput: true
            }).getObfuscatedCode();
        });

        it('match #1: should correctly append code helper into the obfuscated code', () => {
            assert.match(obfuscatedCode, consoleGetterRegExp);
        });

        it('should retain the same disabled console method across repeated function calls', () => {
            let outputCount: number = 0;
            const context = createContext({
                console: {
                    log: () => outputCount++
                }
            });
            const code: string = JavaScriptObfuscator.obfuscate('function tick(x){return x+1} tick(0);', {
                seed: 1,
                stringArray: false,
                compact: false,
                disableConsoleOutput: true
            }).getObfuscatedCode();

            runInContext(code, context);

            const disabledLog: unknown = runInContext('console.log', context);

            runInContext('console.log("initial");', context);
            assert.equal(outputCount, 0);

            for (let index: number = 0; index < 3; index++) {
                assert.equal(runInContext(`tick(${index})`, context), index + 1);
                assert.strictEqual(runInContext('console.log', context), disabledLog);
                runInContext('console.log("repeated");', context);
                assert.equal(outputCount, 0);
            }
        });
    });

    describe("`disableConsoleOutput` option isn't set", () => {
        let obfuscatedCode: string;

        before(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/simple-input.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                disableConsoleOutput: false
            }).getObfuscatedCode();
        });

        it("match #1: shouldn't append code helper into the obfuscated code", () => {
            assert.notMatch(obfuscatedCode, consoleGetterRegExp);
        });
    });
});
