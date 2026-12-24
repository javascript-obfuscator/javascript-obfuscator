import { assert } from 'chai';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../src/options/presets/NoCustomNodes';

import { JavaScriptObfuscator } from '../../../src/JavaScriptObfuscatorFacade';

//
// https://github.com/javascript-obfuscator/javascript-obfuscator/issues/1473
//
describe('Issue #1473', () => {
    it('should keep the options argument of a dynamic import', () => {
        const code: string = `import('./data.json', { with: { type: 'json' } });`;
        const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
            ...NO_ADDITIONAL_NODES_PRESET
        }).getObfuscatedCode();

        assert.equal(obfuscatedCode, `import('./data.json',{'with':{'type':'json'}});`);
    });

    it('should transform the options argument of a dynamic import', () => {
        const code: string = `
            (function () {
                const importOptions = { with: { type: 'json' } };

                return import('./data.json', importOptions);
            })();
        `;
        const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
            ...NO_ADDITIONAL_NODES_PRESET
        }).getObfuscatedCode();

        assert.match(
            obfuscatedCode,
            /const (_0x[a-f0-9]{4,6})=\{'with':\{'type':'json'\}\};return import\('\.\/data\.json',\1\);/
        );
    });

    it('should keep the options argument of an ignored dynamic import', () => {
        const code: string = `import('./data.json', { with: { type: 'json' } });`;
        const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
            ...NO_ADDITIONAL_NODES_PRESET,
            ignoreImports: true,
            stringArray: true,
            stringArrayThreshold: 1
        }).getObfuscatedCode();

        assert.match(obfuscatedCode, /import\('\.\/data\.json',\{'?with'?:\{'?type'?:'json'\}\}\);/);
    });

    it('should keep the options argument of a dynamic import inside an `eval` string', () => {
        const code: string = `eval("import('./data.json', { with: { type: 'json' } });");`;
        const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
            ...NO_ADDITIONAL_NODES_PRESET
        }).getObfuscatedCode();

        assert.match(obfuscatedCode, /import\(.*data\.json.*,\s*\{.*with.*type.*json.*\}\)/);
    });
});
