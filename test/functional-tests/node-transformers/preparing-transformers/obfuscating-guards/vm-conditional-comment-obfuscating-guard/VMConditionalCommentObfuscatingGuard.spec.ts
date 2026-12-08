import { assert } from 'chai';

import { JavaScriptObfuscator } from '../../../../../../src/JavaScriptObfuscatorFacade';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../../src/options/presets/NoCustomNodes';

import { readFileAsString } from '../../../../../helpers/readFileAsString';

describe('VMConditionalCommentObfuscatingGuard', () => {
    const vmConditionalCommentRegExp: RegExp = /javascript-obfuscator *: *vm/;

    describe('Variant #1: free function marked with a `vm` conditional comment', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/free-function.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the body of the marked function (local kept)', () => {
            assert.match(obfuscatedCode, /secretLocal/);
        });

        it('match #3: should obfuscate the unmarked function (local renamed)', () => {
            assert.notMatch(obfuscatedCode, /regularLocal/);
        });
    });

    describe('Variant #2: `vmObfuscation` is `true` (VM pass consumes the markers)', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/free-function.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true,
                vmObfuscation: true
            }).getObfuscatedCode();
        });

        it('match #1: should strip the `vm` conditional comment', () => {
            assert.notMatch(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should obfuscate the marked function (local renamed)', () => {
            assert.notMatch(obfuscatedCode, /secretLocal/);
        });
    });

    describe('Variant #3: outer reference inside a marked function', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/outer-reference.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should rename the outer reference used inside the marked function', () => {
            assert.notMatch(obfuscatedCode, /sharedOuter/);
        });
    });

    describe('Variant #4: marked class method', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/class-method.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the body of the marked method (local kept)', () => {
            assert.match(obfuscatedCode, /methodSecret/);
        });
    });

    describe('Variant #5: marked object method', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/object-method.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the body of the marked object method (local kept)', () => {
            assert.match(obfuscatedCode, /objSecret/);
        });
    });

    describe('Variant #6: marker on the first node of the file', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/first-node.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the marked first function (local kept)', () => {
            assert.match(obfuscatedCode, /firstSecret/);
        });

        it('match #3: should obfuscate the following unmarked function (local renamed)', () => {
            assert.notMatch(obfuscatedCode, /regularValue/);
        });
    });

    describe('Variant #7: marked function nested inside another function', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/nested.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the nested marked function (local kept)', () => {
            assert.match(obfuscatedCode, /nestedSecret/);
        });

        it('match #3: should obfuscate the enclosing function (local renamed)', () => {
            assert.notMatch(obfuscatedCode, /outerLocal/);
        });
    });

    describe('Variant #8: `deadCodeInjection` must not clone a marked body', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/dead-code-donor.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                deadCodeInjection: true,
                deadCodeInjectionThreshold: 1,
                stringArray: false,
                seed: 1
            }).getObfuscatedCode();
        });

        it('does not clone the marked function body into dead code', () => {
            const occurrences: number = (obfuscatedCode.match(/donor-marker-string/g) ?? []).length;

            assert.strictEqual(occurrences, 1);
        });
    });

    describe('Variant #9: `renameProperties` renames shared keys inside a marked function', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/rename-properties-boundary.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                renameProperties: true,
                renamePropertiesMode: 'unsafe'
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should rename the shared property consistently inside the marked function', () => {
            assert.notMatch(obfuscatedCode, /sharedProp/);
        });

        it('match #3: should keep an inside-only property frozen', () => {
            assert.match(obfuscatedCode, /insideOnly/);
        });
    });

    describe('Variant #10: own-line marker on a `const`-assigned arrow function', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/const-arrow.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the body of the marked arrow (local kept)', () => {
            assert.match(obfuscatedCode, /arrowSecretLocal/);
        });

        it('match #3: should obfuscate the unmarked sibling (local renamed)', () => {
            assert.notMatch(obfuscatedCode, /regularArrowLocal/);
        });
    });

    describe('Variant #11: own-line marker on an exported function declaration', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/export-function.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should not obfuscate the body of the marked exported function (local kept)', () => {
            assert.match(obfuscatedCode, /exportSecretLocal/);
        });
    });

    describe('Variant #12: statement immediately adjacent to a marked function (zero gap)', () => {
        let obfuscatedCode: string;

        beforeEach(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/zero-gap-sibling.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                stringArray: true,
                stringArrayThreshold: 1,
                renameGlobals: true
            }).getObfuscatedCode();
        });

        it('match #1: should keep the `vm` conditional comment in the output', () => {
            assert.match(obfuscatedCode, vmConditionalCommentRegExp);
        });

        it('match #2: should keep the marked function string inline (frozen)', () => {
            assert.match(obfuscatedCode, /return\s*['"]markedKeepString['"]/);
        });

        it('match #3: should still extract the adjacent unmarked function string', () => {
            assert.notMatch(obfuscatedCode, /return\s*['"]siblingHideString['"]/);
        });
    });
});
