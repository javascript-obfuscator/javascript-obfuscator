import { assert } from 'chai';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../../helpers/readFileAsString';

import { JavaScriptObfuscator } from '../../../../../src/JavaScriptObfuscatorFacade';

describe('ExportSpecifierTransformer', () => {
    describe('Variant #1: exported constant', () => {
        describe('Variant #1:`renameGlobals` option is enabled', () => {
            const regExp: RegExp = new RegExp(
                'const _0x([a-f0-9]){4,6} *= *0x1; *' + 'export *{_0x([a-f0-9]){4,6} as foo};'
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/exported-constant.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: true
                }).getObfuscatedCode();
            });

            it('should transform export specifier node', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: `renameGlobals` option is disabled', () => {
            const regExp: RegExp = new RegExp('const foo *= *0x1; *' + 'export *{foo};');

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/exported-constant.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: false
                }).getObfuscatedCode();
            });

            it('should not transform export specifier node', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });
    });

    describe('Variant #2: exported import', () => {
        describe('Variant #1:`renameGlobals` option is enabled', () => {
            const regExp: RegExp = new RegExp(
                "import _0x([a-f0-9]){4,6} from *'./bar'; *" + 'export *{_0x([a-f0-9]){4,6} as foo};'
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/exported-import.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: true
                }).getObfuscatedCode();
            });

            it('should transform export specifier node', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: `renameGlobals` option is disabled', () => {
            const regExp: RegExp = new RegExp(
                "import _0x([a-f0-9]){4,6} from *'./bar'; *" + 'export *{_0x([a-f0-9]){4,6} as foo};'
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/exported-import.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    renameGlobals: false
                }).getObfuscatedCode();
            });

            it('should transform export specifier node', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });
    });

    describe('Variant #3: string names', () => {
        describe('Variant #1: exported class', () => {
            const regExp: RegExp =
                /^class Foo *{} *export *{Foo as default, *Foo as 'module\.exports', *Foo as 'foo-bar'};$/;

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/string-names.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET,
                    splitStrings: true,
                    splitStringsChunkLength: 3,
                    stringArray: true,
                    stringArrayThreshold: 1
                }).getObfuscatedCode();
            });

            it('should keep string names of exports', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #2: ignored export', () => {
            const regExp: RegExp = /export *{Foo as default, *Foo as 'module\.exports', *Foo as 'foo-bar'};$/;

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/string-names.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(`// javascript-obfuscator:disable\n${code}`, {
                    ...NO_ADDITIONAL_NODES_PRESET
                }).getObfuscatedCode();
            });

            it('should keep string names of exports', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });

        describe('Variant #3: imported and re-exported names', () => {
            const regExp: RegExp = new RegExp(
                "^import *{'foo-bar' as (_0x[a-f0-9]{4,6})} *from *'./foo'; *\\1\\(\\); *" +
                    "export *{'foo-bar' as 'bar-foo', *'baz-foo'} *from *'./foo';$"
            );

            let obfuscatedCode: string;

            before(() => {
                const code: string = readFileAsString(__dirname + '/fixtures/string-names-imported.js');

                obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                    ...NO_ADDITIONAL_NODES_PRESET
                }).getObfuscatedCode();
            });

            it('should keep string names of imports and exports', () => {
                assert.match(obfuscatedCode, regExp);
            });
        });
    });
});
