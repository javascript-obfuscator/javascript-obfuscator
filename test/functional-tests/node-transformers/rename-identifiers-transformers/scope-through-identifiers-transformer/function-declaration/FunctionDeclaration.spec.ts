import { assert } from 'chai';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../../../helpers/readFileAsString';

import { JavaScriptObfuscator } from '../../../../../../src/JavaScriptObfuscatorFacade';

describe('ScopeThroughIdentifiersTransformer FunctionDeclaration identifiers', () => {
    describe('Variant #1: function declaration is exist', () => {
        const functionNameIdentifierRegExp: RegExp = /function *foo_from_cache *\(\) *\{/;
        const functionCallIdentifierRegExp: RegExp = /foo_from_cache *\( *\);/;

        let obfuscatedCode: string;

        before(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/function-call-with-declaration.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                renameGlobals: true,
                identifierNamesCache: {
                    globalIdentifiers: {
                        foo: 'foo_from_cache'
                    },
                    propertyIdentifiers: {}
                }
            }).getObfuscatedCode();
        });

        it('should transform function name based on identifier names cache', () => {
            assert.match(obfuscatedCode, functionNameIdentifierRegExp);
        });

        it('should transform function call identifier name based on identifier names cache', () => {
            assert.match(obfuscatedCode, functionCallIdentifierRegExp);
        });
    });

    describe('Variant #2: function declaration is missing', () => {
        describe('Variant #1: transformation of function call identifier node name based on identifier names cache', () => {
            const functionCallIdentifierRegExp: RegExp = /foo_from_cache *\( *\);/;

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/function-call-without-declaration.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: true,
                    identifierNamesCache: {
                        globalIdentifiers: {
                            foo: 'foo_from_cache'
                        },
                        propertyIdentifiers: {}
                    }
                }).getObfuscatedCode();
            });

            it('should transform function name', () => {
                assert.match(obfuscatedCode, functionCallIdentifierRegExp);
            });
        });

        describe('Variant #2: ignore transformation of function call identifier node name when no identifier names cache value is available', () => {
            const functionCallIdentifierRegExp: RegExp = /foo *\( *\);/;

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/function-call-without-declaration.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: true,
                    identifierNamesCache: {
                        globalIdentifiers: {},
                        propertyIdentifiers: {}
                    }
                }).getObfuscatedCode();
            });

            it('should not transform function name', () => {
                assert.match(obfuscatedCode, functionCallIdentifierRegExp);
            });
        });
    });
});
