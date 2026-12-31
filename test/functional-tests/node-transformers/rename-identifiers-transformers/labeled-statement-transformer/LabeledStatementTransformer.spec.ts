import { assert } from 'chai';

import { TInputOptions } from '../../../../../src/types/options/TInputOptions';
import { TTypeFromEnum } from '../../../../../src/types/utils/TTypeFromEnum';

import { NO_ADDITIONAL_NODES_PRESET } from '../../../../../src/options/presets/NoCustomNodes';

import { getRegExpMatch } from '../../../../helpers/getRegExpMatch';
import { readFileAsString } from '../../../../helpers/readFileAsString';

import { IdentifierNamesGenerator } from '../../../../../src/enums/generators/identifier-names-generators/IdentifierNamesGenerator';

import { JavaScriptObfuscator } from '../../../../../src/JavaScriptObfuscatorFacade';

type TIdentifierNamesGenerator = TTypeFromEnum<typeof IdentifierNamesGenerator>;

describe('LabeledStatementTransformer', () => {
    describe('transformNode', () => {
        const labeledStatementRegExp: RegExp = /(_0x([a-f0-9]){4,6}): *for/;
        const continueStatementRegExp: RegExp = /continue *(_0x([a-f0-9]){4,6});/;
        const breakStatementRegExp: RegExp = /break *(_0x([a-f0-9]){4,6});/;

        let obfuscatedCode: string,
            firstMatch: string | undefined,
            secondMatch: string | undefined,
            thirdMatch: string | undefined;

        before(() => {
            const code: string = readFileAsString(__dirname + '/fixtures/input.js');

            obfuscatedCode = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET
            }).getObfuscatedCode();

            firstMatch = getRegExpMatch(obfuscatedCode, labeledStatementRegExp);
            secondMatch = getRegExpMatch(obfuscatedCode, continueStatementRegExp);
            thirdMatch = getRegExpMatch(obfuscatedCode, breakStatementRegExp);
        });

        it('should transform `labeledStatement` identifier', () => {
            assert.match(obfuscatedCode, labeledStatementRegExp);
        });

        it('should transform `continueStatement` identifier', () => {
            assert.match(obfuscatedCode, continueStatementRegExp);
        });

        it('should transform `breakStatement` identifier', () => {
            assert.match(obfuscatedCode, breakStatementRegExp);
        });

        it('equal #1: `labeledStatement` identifier name and `labeledStatement` body `breakStatement` should be same', () => {
            assert.equal(firstMatch, secondMatch);
        });

        it('equal #2: `labeledStatement` identifier name and `labeledStatement` body `breakStatement` should be same', () => {
            assert.equal(secondMatch, thirdMatch);
        });
    });

    describe('nested labels', () => {
        const evaluateObfuscatedCode = (
            fixtureName: string,
            identifierNamesGenerator: TIdentifierNamesGenerator,
            seed: number,
            options: TInputOptions = {}
        ): unknown => {
            const code: string = readFileAsString(`${__dirname}/fixtures/${fixtureName}`);
            const obfuscatedCode: string = JavaScriptObfuscator.obfuscate(code, {
                ...NO_ADDITIONAL_NODES_PRESET,
                identifierNamesGenerator,
                seed,
                ...options
            }).getObfuscatedCode();

            return eval(obfuscatedCode);
        };

        const samplesCount: number = 20;

        [
            IdentifierNamesGenerator.HexadecimalIdentifierNamesGenerator,
            IdentifierNamesGenerator.MangledIdentifierNamesGenerator,
            IdentifierNamesGenerator.MangledShuffledIdentifierNamesGenerator
        ].forEach((identifierNamesGenerator: TIdentifierNamesGenerator) => {
            describe(`\`${identifierNamesGenerator}\` identifier names generator`, () => {
                it('should keep the target of `continue` when a generated name is equal to the name of a nested label', () => {
                    for (let seed: number = 1; seed <= samplesCount; seed++) {
                        assert.equal(
                            evaluateObfuscatedCode(
                                'generated-name-equals-nested-label.js',
                                identifierNamesGenerator,
                                seed
                            ),
                            3
                        );
                    }
                });

                ['same-label-static-block.js', 'same-label-nested-function.js'].forEach((fixtureName: string) => {
                    it(`should keep the target of \`continue\` for the same label names: ${fixtureName}`, () => {
                        for (let seed: number = 1; seed <= samplesCount; seed++) {
                            assert.deepEqual(evaluateObfuscatedCode(fixtureName, identifierNamesGenerator, seed), [
                                '0-0',
                                '0-1',
                                '1-0',
                                '1-1'
                            ]);
                        }
                    });
                });

                it('should not use the name of a label inside `javascript-obfuscator:disable` for other labels', () => {
                    for (let seed: number = 1; seed <= samplesCount; seed++) {
                        assert.deepEqual(
                            evaluateObfuscatedCode('ignored-label.js', identifierNamesGenerator, seed),
                            [0, 1]
                        );
                    }
                });

                it('should produce valid code for labels inside injected dead code', () => {
                    for (let seed: number = 1; seed <= samplesCount; seed++) {
                        assert.deepEqual(
                            evaluateObfuscatedCode('dead-code-injection.js', identifierNamesGenerator, seed, {
                                deadCodeInjection: true,
                                deadCodeInjectionThreshold: 1,
                                stringArray: true,
                                stringArrayThreshold: 1
                            }),
                            ['foo', 'bar', 'baz', 'foo', 'bar', 'baz']
                        );
                    }
                });
            });
        });
    });
});
