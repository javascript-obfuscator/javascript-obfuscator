import { assert } from 'chai';
import * as vm from 'vm';

import { StringArrayEncoding } from '../../../src/enums/node-transformers/string-array-transformers/StringArrayEncoding';

import { JavaScriptObfuscator } from '../../../src/JavaScriptObfuscatorFacade';

//
// https://github.com/javascript-obfuscator/javascript-obfuscator/issues/1483
//
describe('Issue #1483', () => {
    it('should decode RC4 strings with a read-only indexed property on Array.prototype', () => {
        const code: string = `
            Object.defineProperty(Array.prototype, 1, {});
            'hello world';
        `;
        const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
            seed: 1,
            stringArrayEncoding: [StringArrayEncoding.Rc4],
            stringArrayRotate: false,
            stringArrayThreshold: 1
        }).getObfuscatedCode();

        assert.strictEqual(vm.runInNewContext(obfuscatedCode), 'hello world');
    });
});
