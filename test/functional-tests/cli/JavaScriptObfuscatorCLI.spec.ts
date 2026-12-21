import * as fs from 'fs';
import * as path from 'path';
import * as rimraf from 'rimraf';
import * as sinon from 'sinon';
import { resolveSources } from 'source-map-resolve';

import { assert } from 'chai';

import { ISourceMap } from '../../../src/interfaces/source-code/ISourceMap';

import { StdoutWriteMock } from '../../mocks/StdoutWriteMock';

import { AdvertisementUtils } from '../../../src/utils/AdvertisementUtils';
import { JavaScriptObfuscatorCLI } from '../../../src/JavaScriptObfuscatorCLIFacade';
import { ProApiClient } from '../../../src/pro-api/ProApiClient';
import { ApiError } from '../../../src/pro-api/ApiError';
import { parseSourceMapFromObfuscatedCode } from '../../helpers/parseSourceMapFromObfuscatedCode';

describe('JavaScriptObfuscatorCLI', function (): void {
    this.timeout(100000);

    const expectedError: RegExp = /Given input path must be a valid/;

    const fixturesDirName: string = path.join('test', 'fixtures');
    const fixtureFileName: string = 'sample.js';
    const fixtureFilePath: string = path.join(fixturesDirName, fixtureFileName);
    const outputDirName: string = path.join('test', 'tmp');
    const outputFileName: string = 'sample-obfuscated.js';
    const outputFilePath: string = path.join(outputDirName, outputFileName);
    const configDirName: string = path.join('test', 'fixtures');
    const configFileName: string = 'config.js';
    const configFilePath: string = path.join(configDirName, configFileName);

    describe('run', () => {
        before(async () => {
            fs.mkdirSync(outputDirName, { recursive: true });
        });

        describe('Variant #1: obfuscation of single file', () => {
            describe('--output` option is set', () => {
                describe('Variant #1: input file path is before options', () => {
                    let isFileExist: boolean;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0'
                        ]);

                        isFileExist = fs.existsSync(outputFilePath);
                    });

                    it('should create file with obfuscated code in `--output` directory', () => {
                        assert.equal(isFileExist, true);
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                    });
                });

                describe('Variant #2: input file path is after options', () => {
                    let isFileExist: boolean;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0',
                            fixtureFilePath
                        ]);

                        isFileExist = fs.existsSync(outputFilePath);
                    });

                    it('should create file with obfuscated code in `--output` directory', () => {
                        assert.equal(isFileExist, true);
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                    });
                });
            });

            describe("`--output` option isn't set", () => {
                describe('Variant #1: default behaviour', () => {
                    let outputFixturesFilePath: string, isFileExist: boolean;

                    before(async () => {
                        outputFixturesFilePath = path.join(fixturesDirName, outputFileName);

                        await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator', fixtureFilePath]);

                        isFileExist = fs.existsSync(outputFixturesFilePath);
                    });

                    it(`should create file \`${outputFileName}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist, true);
                    });

                    after(() => {
                        fs.unlinkSync(outputFixturesFilePath);
                    });
                });

                describe('Variant #2: invalid input file path', () => {
                    it(`should throw an error`, async () => {
                        try {
                            await await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                path.join('wrong', 'file', 'path')
                            ]);
                            assert.fail('Expected error was not thrown');
                        } catch (error) {
                            assert.match((error as Error).message, expectedError);
                        }
                    });
                });

                describe("Variant #3: input file extension isn't `.js`", () => {
                    const expectedError: RegExp = /Given input path must be a valid/;
                    const outputFileName: string = 'sample-obfuscated.ts';
                    const outputFilePath: string = path.join(outputDirName, outputFileName);

                    before(async () => {
                        fs.writeFileSync(outputFilePath, 'data');
                    });

                    it(`should throw an error`, async () => {
                        try {
                            await await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator', outputFilePath]);
                            assert.fail('Expected error was not thrown');
                        } catch (error) {
                            assert.match((error as Error).message, expectedError);
                        }
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                    });
                });
            });

            describe('--exclude option', () => {
                describe('Variant #1: --exclude option is pointed on different file', () => {
                    let isFileExist: boolean;

                    before(async () => {
                        await await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--exclude',
                            path.join('**', 'foo.js')
                        ]);

                        isFileExist = fs.existsSync(outputFilePath);
                    });

                    it('should create file with obfuscated code in `--output` directory', () => {
                        assert.equal(isFileExist, true);
                    });
                });

                describe('Variant #2: --exclude option is pointed on input file', () => {
                    it('should throw an error', async () => {
                        try {
                            await await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                fixtureFilePath,
                                '--output',
                                outputFilePath,
                                '--exclude',
                                path.join('**', 'sample.js')
                            ]);
                            assert.fail('Expected error was not thrown');
                        } catch (error) {
                            assert.match((error as Error).message, expectedError);
                        }
                    });
                });
            });
        });

        describe('Variant #2: obfuscation of directory', () => {
            describe(`Variant #1: default behaviour`, () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                const outputFileName1: string = 'foo-obfuscated.js';
                const outputFileName2: string = 'bar-obfuscated.js';
                const outputFileName3: string = 'baz-obfuscated.js';
                const readFileEncoding = 'utf8';
                const regExp1: RegExp = /^var a1_0x(\w){4,6} *= *0x1;$/;
                const regExp2: RegExp = /^var a0_0x(\w){4,6} *= *0x2;$/;

                let outputFixturesFilePath1: string,
                    outputFixturesFilePath2: string,
                    outputFixturesFilePath3: string,
                    isFileExist1: boolean,
                    isFileExist2: boolean,
                    isFileExist3: boolean,
                    fileContent1: string,
                    fileContent2: string;

                before(async () => {
                    outputFixturesFilePath1 = path.join(directoryPath, outputFileName1);
                    outputFixturesFilePath2 = path.join(directoryPath, outputFileName2);
                    outputFixturesFilePath3 = path.join(directoryPath, outputFileName3);

                    await await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--rename-globals',
                        'true'
                    ]);

                    isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                    isFileExist2 = fs.existsSync(outputFixturesFilePath2);
                    isFileExist3 = fs.existsSync(outputFixturesFilePath3);

                    fileContent1 = fs.readFileSync(outputFixturesFilePath1, readFileEncoding);
                    fileContent2 = fs.readFileSync(outputFixturesFilePath2, readFileEncoding);
                });

                it(`should create file \`${outputFileName1}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist1, true);
                });

                it(`should create file \`${outputFileName2}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist2, true);
                });

                it(`shouldn't create file \`${outputFileName3}\` in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist3, false);
                });

                it(`match #1: should create file with obfuscated code with prefixed identifier`, () => {
                    assert.match(fileContent1, regExp1);
                });

                it(`match #2: should create file with obfuscated code with prefixed identifier`, () => {
                    assert.match(fileContent2, regExp2);
                });

                after(() => {
                    rimraf.sync(outputFixturesFilePath1);
                    rimraf.sync(outputFixturesFilePath2);
                });
            });

            describe('Variant #2: obfuscation of directory with `identifiersPrefix` option value', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                const identifiersPrefix: string = 'foo';
                const outputFileName1: string = 'foo-obfuscated.js';
                const outputFileName2: string = 'bar-obfuscated.js';
                const readFileEncoding = 'utf8';
                const regExp1: RegExp = /^var foo1_0x(\w){4,6} *= *0x1;$/;
                const regExp2: RegExp = /^var foo0_0x(\w){4,6} *= *0x2;$/;

                let outputFixturesFilePath1: string,
                    outputFixturesFilePath2: string,
                    isFileExist1: boolean,
                    isFileExist2: boolean,
                    fileContent1: string,
                    fileContent2: string;

                before(async () => {
                    outputFixturesFilePath1 = path.join(directoryPath, outputFileName1);
                    outputFixturesFilePath2 = path.join(directoryPath, outputFileName2);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--identifiers-prefix',
                        identifiersPrefix,
                        '--rename-globals',
                        'true'
                    ]);

                    isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                    isFileExist2 = fs.existsSync(outputFixturesFilePath2);

                    fileContent1 = fs.readFileSync(outputFixturesFilePath1, readFileEncoding);
                    fileContent2 = fs.readFileSync(outputFixturesFilePath2, readFileEncoding);
                });

                it(`should create file \`${outputFileName1}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist1, true);
                });

                it(`should create file \`${outputFileName2}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist2, true);
                });

                it(`match #1: should create file with obfuscated code with prefixed identifier`, () => {
                    assert.match(fileContent1, regExp1);
                });

                it(`match #2: should create file with obfuscated code with prefixed identifier`, () => {
                    assert.match(fileContent2, regExp2);
                });

                after(() => {
                    rimraf.sync(outputFixturesFilePath1);
                    rimraf.sync(outputFixturesFilePath2);
                });
            });

            describe('Variant #3: obfuscation of directory with `output` option', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                const outputDirectoryName: string = 'obfuscated';
                const outputDirectoryPath: string = path.join(directoryPath, outputDirectoryName);
                const outputFileName1: string = 'foo.js';
                const outputFileName2: string = 'bar.js';
                const outputFileName3: string = 'baz.js';

                let outputFixturesFilePath1: string,
                    outputFixturesFilePath2: string,
                    outputFixturesFilePath3: string,
                    isFileExist1: boolean,
                    isFileExist2: boolean,
                    isFileExist3: boolean;

                before(async () => {
                    outputFixturesFilePath1 = path.join(outputDirectoryPath, outputFileName1);
                    outputFixturesFilePath2 = path.join(outputDirectoryPath, outputFileName2);
                    outputFixturesFilePath3 = path.join(outputDirectoryPath, outputFileName3);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--output',
                        outputDirectoryPath
                    ]);

                    isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                    isFileExist2 = fs.existsSync(outputFixturesFilePath2);
                    isFileExist3 = fs.existsSync(outputFixturesFilePath3);
                });

                it(
                    `should create file \`${outputFileName1}\` with obfuscated code in ` +
                        `\`${path.join(fixturesDirName, outputDirectoryName)}\` directory`,
                    () => {
                        assert.equal(isFileExist1, true);
                    }
                );

                it(
                    `should create file \`${outputFileName2}\` with obfuscated code in ` +
                        `\`${path.join(fixturesDirName, outputDirectoryName)}\` directory`,
                    () => {
                        assert.equal(isFileExist2, true);
                    }
                );

                it(
                    `shouldn't create file \`${outputFileName3}\` in ` +
                        `\`${path.join(fixturesDirName, outputDirectoryName)}\` directory`,
                    () => {
                        assert.equal(isFileExist3, false);
                    }
                );

                after(() => {
                    rimraf.sync(outputDirectoryPath);
                });
            });

            describe('Variant #4: --exclude option', () => {
                describe('Variant #1: --exclude option is pointed on different file', () => {
                    const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                    const outputFileName1: string = 'foo-obfuscated.js';
                    const outputFileName2: string = 'bar-obfuscated.js';
                    const outputFileName3: string = 'baz-obfuscated.js';
                    const readFileEncoding = 'utf8';
                    const regExp1: RegExp = /^var a1_0x(\w){4,6} *= *0x1;$/;
                    const regExp2: RegExp = /^var a0_0x(\w){4,6} *= *0x2;$/;

                    let outputFixturesFilePath1: string,
                        outputFixturesFilePath2: string,
                        outputFixturesFilePath3: string,
                        isFileExist1: boolean,
                        isFileExist2: boolean,
                        isFileExist3: boolean,
                        fileContent1: string,
                        fileContent2: string;

                    before(async () => {
                        outputFixturesFilePath1 = path.join(directoryPath, outputFileName1);
                        outputFixturesFilePath2 = path.join(directoryPath, outputFileName2);
                        outputFixturesFilePath3 = path.join(directoryPath, outputFileName3);

                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            directoryPath,
                            '--exclude',
                            path.join('**', 'bark.js'),
                            '--rename-globals',
                            'true'
                        ]);

                        isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                        isFileExist2 = fs.existsSync(outputFixturesFilePath2);
                        isFileExist3 = fs.existsSync(outputFixturesFilePath3);

                        fileContent1 = fs.readFileSync(outputFixturesFilePath1, readFileEncoding);
                        fileContent2 = fs.readFileSync(outputFixturesFilePath2, readFileEncoding);
                    });

                    it(`should create file \`${outputFileName1}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist1, true);
                    });

                    it(`should create file \`${outputFileName2}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist2, true);
                    });

                    it(`shouldn't create file \`${outputFileName3}\` in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist3, false);
                    });

                    it(`match #1: should create file with obfuscated code with prefixed identifier`, () => {
                        assert.match(fileContent1, regExp1);
                    });

                    it(`match #2: should create file with obfuscated code with prefixed identifier`, () => {
                        assert.match(fileContent2, regExp2);
                    });

                    after(() => {
                        rimraf.sync(outputFixturesFilePath1);
                        rimraf.sync(outputFixturesFilePath2);
                    });
                });

                describe('Variant #2: --exclude option is pointed on file under obfuscating directory', () => {
                    const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                    const outputFileName1: string = 'foo-obfuscated.js';
                    const outputFileName2: string = 'bar-obfuscated.js';
                    const outputFileName3: string = 'baz-obfuscated.js';
                    const readFileEncoding = 'utf8';
                    const regExp1: RegExp = /^var a0_0x(\w){4,6} *= *0x2;$/;

                    let outputFixturesFilePath1: string,
                        outputFixturesFilePath2: string,
                        outputFixturesFilePath3: string,
                        isFileExist1: boolean,
                        isFileExist2: boolean,
                        isFileExist3: boolean,
                        fileContent1: string;

                    before(async () => {
                        outputFixturesFilePath1 = path.join(directoryPath, outputFileName1);
                        outputFixturesFilePath2 = path.join(directoryPath, outputFileName2);
                        outputFixturesFilePath3 = path.join(directoryPath, outputFileName3);

                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            directoryPath,
                            '--exclude',
                            path.join('**', 'foo.js'),
                            '--rename-globals',
                            'true'
                        ]);

                        isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                        isFileExist2 = fs.existsSync(outputFixturesFilePath2);
                        isFileExist3 = fs.existsSync(outputFixturesFilePath3);

                        fileContent1 = fs.readFileSync(outputFixturesFilePath2, readFileEncoding);
                    });

                    it(`shouldn't create file \`${outputFileName1}\` in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist1, false);
                    });

                    it(`should create file \`${outputFileName2}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist2, true);
                    });

                    it(`shouldn't create file \`${outputFileName3}\` in \`${fixturesDirName}\` directory`, () => {
                        assert.equal(isFileExist3, false);
                    });

                    it(`match #1: should create file with obfuscated code with prefixed identifier`, () => {
                        assert.match(fileContent1, regExp1);
                    });

                    after(() => {
                        rimraf.sync(outputFixturesFilePath1);
                        rimraf.sync(outputFixturesFilePath2);
                    });
                });
            });
        });

        describe('`--sourceMap` option is set', () => {
            const outputSourceMapPath: string = `${outputFilePath}.map`;

            describe('Variant #1: `--sourceMapMode` option value is `separate`', () => {
                describe('Variant #1: default behaviour', () => {
                    let isFileExist: boolean,
                        resolvedSources: string,
                        sourceCodeContent: string,
                        sourceMapObject: ISourceMap;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0',
                            '--source-map',
                            'true'
                        ]);

                        try {
                            sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                            const sourceMapContent: string = fs.readFileSync(outputSourceMapPath, { encoding: 'utf8' });

                            isFileExist = true;
                            sourceMapObject = JSON.parse(sourceMapContent);

                            await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                resolvedSources =
                                    typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                resolve();
                            });
                            });
                        } catch (e) {
                            isFileExist = false;
                        }
                    });

                    it('should create file with source map in the same directory as output file', () => {
                        assert.equal(isFileExist, true);
                    });

                    it('source map from created file should contains property `version`', () => {
                        assert.property(sourceMapObject, 'version');
                    });

                    it('source map from created file should contains property `names`', () => {
                        assert.property(sourceMapObject, 'names');
                    });

                    it('should resolve correct sources from source map', () => {
                        assert.equal(resolvedSources, sourceCodeContent);
                    });

                    after(() => {
                        rimraf.sync(outputFilePath);
                        rimraf.sync(outputSourceMapPath);
                    });
                });

                describe('Variant #2: `sourceMapBaseUrl` option is set', () => {
                    let isFileExist: boolean,
                        resolvedSources: string,
                        sourceCodeContent: string,
                        sourceMapObject: ISourceMap;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0',
                            '--source-map',
                            'true',
                            '--source-map-base-url',
                            'http://localhost:9000/'
                        ]);

                        try {
                            sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                            const sourceMapContent: string = fs.readFileSync(outputSourceMapPath, { encoding: 'utf8' });

                            isFileExist = true;
                            sourceMapObject = JSON.parse(sourceMapContent);

                            await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                resolvedSources =
                                    typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                resolve();
                            });
                            });
                        } catch (e) {
                            isFileExist = false;
                        }
                    });

                    it('should create file with source map in the same directory as output file', () => {
                        assert.equal(isFileExist, true);
                    });

                    it('source map from created file should contains property `version`', () => {
                        assert.property(sourceMapObject, 'version');
                    });

                    it('source map from created file should contains property `names`', () => {
                        assert.property(sourceMapObject, 'names');
                    });

                    it('should resolve correct sources from source map', () => {
                        assert.equal(resolvedSources, sourceCodeContent);
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                        fs.unlinkSync(outputSourceMapPath);
                    });
                });

                describe('Variant #3: `--sourceMapFileName` option is set', () => {
                    const sourceMapFileName: string = 'test';
                    const sourceMapFilePath: string = `${sourceMapFileName}.js.map`;
                    const outputSourceMapFilePath: string = path.join(outputDirName, sourceMapFilePath);

                    let isFileExist: boolean,
                        resolvedSources: string,
                        sourceCodeContent: string,
                        sourceMapObject: ISourceMap;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0',
                            '--source-map',
                            'true',
                            '--source-map-file-name',
                            sourceMapFileName
                        ]);

                        try {
                            sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                            const sourceMapContent: string = fs.readFileSync(outputSourceMapFilePath, {
                                encoding: 'utf8'
                            });

                            isFileExist = true;
                            sourceMapObject = JSON.parse(sourceMapContent);

                            await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                resolvedSources =
                                    typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                resolve();
                            });
                            });
                        } catch (e) {
                            isFileExist = false;
                        }
                    });

                    it('should create source map file with given name in the same directory as output file', () => {
                        assert.equal(isFileExist, true);
                    });

                    it('source map from created file should contains property `version`', () => {
                        assert.property(sourceMapObject, 'version');
                    });

                    it('source map from created file should contains property `names`', () => {
                        assert.property(sourceMapObject, 'names');
                    });

                    it('should resolve correct sources from source map', () => {
                        assert.equal(resolvedSources, sourceCodeContent);
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                        fs.unlinkSync(outputSourceMapFilePath);
                    });
                });

                describe('Variant #4: `sourceMapSourcesMode` option is set', () => {
                    describe('Variant #1: `sourcesContent` value', () => {
                        const expectedSourceMapSourceName: string = 'sourceMap';

                        let isFileExist: boolean,
                            resolvedSources: string,
                            sourceCodeContent: string,
                            sourceMapObject: ISourceMap;

                        before(async () => {
                            await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                fixtureFilePath,
                                '--output',
                                outputFilePath,
                                '--compact',
                                'true',
                                '--self-defending',
                                '0',
                                '--source-map',
                                'true',
                                '--source-map-sources-mode',
                                'sources-content'
                            ]);

                            try {
                                sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                                const sourceMapContent: string = fs.readFileSync(outputSourceMapPath, {
                                    encoding: 'utf8'
                                });

                                isFileExist = true;
                                sourceMapObject = JSON.parse(sourceMapContent);

                                await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                    resolvedSources =
                                        typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                    resolve();
                                });
                                });
                            } catch (e) {
                                isFileExist = false;
                            }
                        });

                        it('should create file with source map in the same directory as output file', () => {
                            assert.equal(isFileExist, true);
                        });

                        it('source map from created file should contains property `sources`', () => {
                            assert.property(sourceMapObject, 'sources');
                        });

                        it('source map from created file should contains property `sourcesContent`', () => {
                            assert.property(sourceMapObject, 'sourcesContent');
                        });

                        it('source map source should has correct sources', () => {
                            assert.equal(sourceMapObject.sources[0], expectedSourceMapSourceName);
                        });

                        it('source map source should has correct sources content', () => {
                            assert.equal(sourceMapObject.sourcesContent[0], sourceCodeContent);
                        });

                        it('should resolve correct sources from source map', () => {
                            assert.equal(resolvedSources, sourceCodeContent);
                        });

                        after(() => {
                            rimraf.sync(outputFilePath);
                            rimraf.sync(outputSourceMapPath);
                        });
                    });

                    describe('Variant #2: `sources` value', () => {
                        const expectedSourceMapSourceName: string = path.basename(fixtureFileName);

                        let isFileExist: boolean,
                            resolvedSources: string,
                            sourceCodeContent: string,
                            sourceMapObject: ISourceMap;

                        before(async () => {
                            await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                fixtureFilePath,
                                '--output',
                                outputFilePath,
                                '--compact',
                                'true',
                                '--self-defending',
                                '0',
                                '--source-map',
                                'true',
                                '--source-map-sources-mode',
                                'sources'
                            ]);

                            try {
                                sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                                const sourceMapContent: string = fs.readFileSync(outputSourceMapPath, {
                                    encoding: 'utf8'
                                });

                                isFileExist = true;
                                sourceMapObject = JSON.parse(sourceMapContent);

                                await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                    resolvedSources =
                                        typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                    resolve();
                                });
                                });
                            } catch (e) {
                                isFileExist = false;
                            }
                        });

                        it('should create file with source map in the same directory as output file', () => {
                            assert.equal(isFileExist, true);
                        });

                        it('source map from created file should contains property `sources`', () => {
                            assert.property(sourceMapObject, 'sources');
                        });

                        it('source map from created file should not contains property `sourcesContent`', () => {
                            assert.notProperty(sourceMapObject, 'sourcesContent');
                        });

                        it('source map source should has correct sources', () => {
                            assert.equal(sourceMapObject.sources[0], expectedSourceMapSourceName);
                        });

                        it('should resolve correct sources from source map', () => {
                            assert.equal(resolvedSources, sourceCodeContent);
                        });

                        after(() => {
                            rimraf.sync(outputFilePath);
                            rimraf.sync(outputSourceMapPath);
                        });
                    });
                });
            });

            describe('Variant #2: `--sourceMapMode` option is `inline`', () => {
                describe('Variant #1: default behaviour', () => {
                    let isFileExist: boolean,
                        resolvedSources: string,
                        sourceCodeContent: string,
                        sourceMapObject: ISourceMap;

                    before(async () => {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            fixtureFilePath,
                            '--output',
                            outputFilePath,
                            '--compact',
                            'true',
                            '--self-defending',
                            '0',
                            '--source-map',
                            'true',
                            '--source-map-mode',
                            'inline'
                        ]);

                        isFileExist = fs.existsSync(outputSourceMapPath);

                        sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                        const obfuscatedCodeContent = fs.readFileSync(outputFilePath, { encoding: 'utf8' });

                        sourceMapObject = parseSourceMapFromObfuscatedCode(obfuscatedCodeContent);

                        await new Promise<void>((resolve) => {
                            resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                resolvedSources =
                                    typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                resolve();
                            });
                        });
                    });

                    it("shouldn't create file with source map", () => {
                        assert.equal(isFileExist, false);
                    });

                    it('should resolve correct sources from source map', () => {
                        assert.equal(resolvedSources, sourceCodeContent);
                    });

                    after(() => {
                        fs.unlinkSync(outputFilePath);
                    });
                });

                describe('Variant #2: `sourceMapSourcesMode` option is set', () => {
                    describe('Variant #1: `sourcesContent` value', () => {
                        const expectedSourceMapSourceName: string = 'sourceMap';

                        let isFileExist: boolean,
                            resolvedSources: string,
                            sourceCodeContent: string,
                            sourceMapObject: ISourceMap;

                        before(async () => {
                            await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                fixtureFilePath,
                                '--output',
                                outputFilePath,
                                '--compact',
                                'true',
                                '--self-defending',
                                '0',
                                '--source-map',
                                'true',
                                '--source-map-mode',
                                'inline',
                                '--source-map-sources-mode',
                                'sources-content'
                            ]);

                            isFileExist = fs.existsSync(outputSourceMapPath);

                            sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                            const obfuscatedCodeContent = fs.readFileSync(outputFilePath, { encoding: 'utf8' });
                            sourceMapObject = parseSourceMapFromObfuscatedCode(obfuscatedCodeContent);

                            await new Promise<void>((resolve) => {
                                resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                    resolvedSources =
                                        typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                    resolve();
                                });
                            });
                        });

                        it("shouldn't create file with source map", () => {
                            assert.equal(isFileExist, false);
                        });

                        it('source map from created file should contains property `sources`', () => {
                            assert.property(sourceMapObject, 'sources');
                        });

                        it('source map from created file should contains property `sourcesContent`', () => {
                            assert.property(sourceMapObject, 'sourcesContent');
                        });

                        it('source map source should has correct sources', () => {
                            assert.equal(sourceMapObject.sources[0], expectedSourceMapSourceName);
                        });

                        it('source map source should has correct sources content', () => {
                            assert.equal(sourceMapObject.sourcesContent[0], sourceCodeContent);
                        });

                        it('should resolve correct sources from source map', () => {
                            assert.equal(resolvedSources, sourceCodeContent);
                        });

                        after(() => {
                            fs.unlinkSync(outputFilePath);
                        });
                    });

                    describe('Variant #2: `sources` value', () => {
                        const expectedSourceMapSourceName: string = path.basename(fixtureFileName);

                        let isFileExist: boolean,
                            resolvedSources: string,
                            sourceCodeContent: string,
                            sourceMapObject: ISourceMap;

                        before(async () => {
                            await JavaScriptObfuscatorCLI.obfuscate([
                                'node',
                                'javascript-obfuscator',
                                fixtureFilePath,
                                '--output',
                                outputFilePath,
                                '--compact',
                                'true',
                                '--self-defending',
                                '0',
                                '--source-map',
                                'true',
                                '--source-map-mode',
                                'inline',
                                '--source-map-sources-mode',
                                'sources'
                            ]);

                            isFileExist = fs.existsSync(outputSourceMapPath);

                            sourceCodeContent = fs.readFileSync(fixtureFilePath, { encoding: 'utf8' });
                            const obfuscatedCodeContent = fs.readFileSync(outputFilePath, { encoding: 'utf8' });
                            sourceMapObject = parseSourceMapFromObfuscatedCode(obfuscatedCodeContent);

                            await new Promise<void>((resolve) => {
                                resolveSources(sourceMapObject, fixtureFilePath, fs.readFile, (error, result) => {
                                    resolvedSources =
                                        typeof result.sourcesContent[0] === 'string' ? result.sourcesContent[0] : '';
                                    resolve();
                                });
                            });
                        });

                        it("shouldn't create file with source map", () => {
                            assert.equal(isFileExist, false);
                        });

                        it('source map from created file should contains property `sources`', () => {
                            assert.property(sourceMapObject, 'sources');
                        });

                        it('source map from created file should contains property `sourcesContent`', () => {
                            assert.notProperty(sourceMapObject, 'sourcesContent');
                        });

                        it('source map source should has correct sources', () => {
                            assert.equal(sourceMapObject.sources[0], expectedSourceMapSourceName);
                        });

                        it('should resolve correct sources from source map', () => {
                            assert.equal(resolvedSources, sourceCodeContent);
                        });

                        after(() => {
                            fs.unlinkSync(outputFilePath);
                        });
                    });
                });
            });
        });

        describe('help output', () => {
            let callback: sinon.SinonSpy<any, void>, stdoutWriteMock: StdoutWriteMock, stubExit: sinon.SinonStub;

            beforeEach(() => {
                stubExit = sinon.stub(process, 'exit');
                callback = sinon.spy(console, 'log');
                stdoutWriteMock = new StdoutWriteMock(process.stdout.write);
            });

            describe('`--help` option is set without any additional parameters', () => {
                let isConsoleLogCalled: boolean;

                beforeEach(async () => {
                    stdoutWriteMock.mute();

                    await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator', '--help']);

                    stdoutWriteMock.restore();
                    isConsoleLogCalled = callback.called;
                });

                it('should print `console.log` help', () => {
                    assert.equal(isConsoleLogCalled, true);
                });
            });

            describe('`--help` option is set before file path', () => {
                let isConsoleLogCalled: boolean;

                beforeEach(async () => {
                    stdoutWriteMock.mute();

                    await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator', '--help', fixtureFilePath]);

                    stdoutWriteMock.restore();
                    isConsoleLogCalled = callback.called;
                });

                it('should print `console.log` help', () => {
                    assert.equal(isConsoleLogCalled, true);
                });
            });

            describe('`--help` option is set after file path', () => {
                let isConsoleLogCalled: boolean;

                beforeEach(async () => {
                    stdoutWriteMock.mute();

                    await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator', fixtureFilePath, '--help']);

                    stdoutWriteMock.restore();
                    isConsoleLogCalled = callback.called;
                });

                it('should print `console.log` help', () => {
                    assert.equal(isConsoleLogCalled, true);
                });
            });

            describe('no arguments passed', () => {
                let isConsoleLogCalled: boolean;

                beforeEach(async () => {
                    stdoutWriteMock.mute();

                    await JavaScriptObfuscatorCLI.obfuscate(['node', 'javascript-obfuscator']);

                    stdoutWriteMock.restore();
                    isConsoleLogCalled = callback.called;
                });

                it('should print `console.log` help', () => {
                    assert.equal(isConsoleLogCalled, true);
                });
            });

            afterEach(() => {
                stubExit.restore();
                callback.restore();
            });
        });

        describe('`--config` option is set', () => {
            describe('Base options', () => {
                const outputSourceMapPath: string = `${outputFilePath}.map`;

                let isFileExist: boolean, sourceMapObject: any;

                before(async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputFilePath,
                        '--config',
                        configFilePath
                    ]);

                    try {
                        const content: string = fs.readFileSync(outputSourceMapPath, { encoding: 'utf8' });

                        isFileExist = true;
                        sourceMapObject = JSON.parse(content);
                    } catch (e) {
                        isFileExist = false;
                    }
                });

                it('should create file with source map in the same directory as output file', () => {
                    assert.equal(isFileExist, true);
                });

                it('source map from created file should contains property `version`', () => {
                    assert.property(sourceMapObject, 'version');
                });

                it('source map from created file should contains property `sources`', () => {
                    assert.property(sourceMapObject, 'sources');
                });

                it('source map from created file should contains property `names`', () => {
                    assert.property(sourceMapObject, 'names');
                });

                after(() => {
                    fs.unlinkSync(outputFilePath);
                    fs.unlinkSync(outputSourceMapPath);
                });
            });

            describe('`--exclude` option', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');
                const outputFileName1: string = 'foo-obfuscated.js';
                const outputFileName2: string = 'bar-obfuscated.js';

                let outputFixturesFilePath1: string,
                    outputFixturesFilePath2: string,
                    isFileExist1: boolean,
                    isFileExist2: boolean;

                before(async () => {
                    outputFixturesFilePath1 = path.join(directoryPath, outputFileName1);
                    outputFixturesFilePath2 = path.join(directoryPath, outputFileName2);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--config',
                        configFilePath
                    ]);

                    isFileExist1 = fs.existsSync(outputFixturesFilePath1);
                    isFileExist2 = fs.existsSync(outputFixturesFilePath2);
                });

                it(`shouldn't create file \`${outputFileName1}\` in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist1, false);
                });

                it(`should create file \`${outputFileName2}\` with obfuscated code in \`${fixturesDirName}\` directory`, () => {
                    assert.equal(isFileExist2, true);
                });

                after(() => {
                    rimraf.sync(outputFixturesFilePath1);
                    rimraf.sync(outputFixturesFilePath2);
                });
            });
        });

        describe('`--config` option is set but overridden by CLI option', () => {
            const outputSourceMapPath: string = `${outputFilePath}.map`;

            let isFileExist: boolean;

            before(async () => {
                await JavaScriptObfuscatorCLI.obfuscate([
                    'node',
                    'javascript-obfuscator',
                    fixtureFilePath,
                    '--output',
                    outputFilePath,
                    '--config',
                    configFilePath,
                    '--source-map',
                    'false'
                ]);

                try {
                    fs.readFileSync(outputSourceMapPath, { encoding: 'utf8' });

                    isFileExist = true;
                } catch (e) {
                    isFileExist = false;
                }
            });

            it('should create file without source map in the same directory as output file', () => {
                assert.equal(isFileExist, false);
            });

            after(() => {
                fs.unlinkSync(outputFilePath);
            });
        });

        describe('Logging', () => {
            describe('Obfuscating file message', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');

                const inputFileName1: string = 'foo.js';
                const inputFileName2: string = 'bar.js';
                const inputFilePath1: string = path.join(directoryPath, inputFileName1);
                const inputFilePath2: string = path.join(directoryPath, inputFileName2);

                const outputFileName1: string = 'foo-obfuscated.js';
                const outputFileName2: string = 'bar-obfuscated.js';
                const outputFilePath1: string = path.join(directoryPath, outputFileName1);
                const outputFilePath2: string = path.join(directoryPath, outputFileName2);

                const expectedLoggingMessage1: string = `[javascript-obfuscator-cli] Obfuscating file: ${inputFilePath1}...`;
                const expectedLoggingMessage2: string = `[javascript-obfuscator-cli] Obfuscating file: ${inputFilePath2}...`;

                let consoleLogSpy: sinon.SinonSpy<any, void>,
                    loggingMessageResult1: string,
                    loggingMessageResult2: string;

                before(async () => {
                    consoleLogSpy = sinon.spy(console, 'log');

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--rename-globals',
                        'true'
                    ]);

                    loggingMessageResult1 = consoleLogSpy.getCall(1).args[0];
                    loggingMessageResult2 = consoleLogSpy.getCall(0).args[0];
                });

                it('Variant #1: should log file name to the console', () => {
                    assert.include(loggingMessageResult1, expectedLoggingMessage1);
                });

                it('Variant #2: should log file name to the console', () => {
                    assert.include(loggingMessageResult2, expectedLoggingMessage2);
                });

                after(() => {
                    rimraf.sync(outputFilePath1);
                    rimraf.sync(outputFilePath2);
                    consoleLogSpy.restore();
                });
            });

            describe('Error message', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation-error');

                const inputFileName: string = 'foo.js';
                const inputFilePath: string = path.join(directoryPath, inputFileName);

                const expectedLoggingMessage1: string = `[javascript-obfuscator-cli] Error in file: ${inputFilePath}...`;

                let consoleLogSpy: sinon.SinonSpy<any, void>, loggingMessageResult: string;

                before(async () => {
                    consoleLogSpy = sinon.spy(console, 'log');

                    try {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            directoryPath,
                            '--rename-globals',
                            'true'
                        ]);
                    } catch {}

                    loggingMessageResult = consoleLogSpy.getCall(1).args[0];
                });

                it('Should log file name to the console', () => {
                    assert.include(loggingMessageResult, expectedLoggingMessage1);
                });

                after(() => {
                    consoleLogSpy.restore();
                });
            });
        });

        describe('`--advertisement` option', () => {
            const advertisementText: string = 'JavaScript Obfuscator Pro';

            let shouldShowAdvertisementStub: sinon.SinonStub,
                consoleLogStub: sinon.SinonStub;

            const isAdvertisementLogged = (): boolean =>
                consoleLogStub
                    .getCalls()
                    .some((call) =>
                        call.args.some((arg) => typeof arg === 'string' && arg.includes(advertisementText))
                    );

            beforeEach(() => {
                shouldShowAdvertisementStub = sinon
                    .stub(AdvertisementUtils, 'shouldShowAdvertisement')
                    .callsFake((advertisement: boolean): boolean => advertisement);
                consoleLogStub = sinon.stub(console, 'log');
            });

            afterEach(() => {
                shouldShowAdvertisementStub.restore();
                consoleLogStub.restore();
                rimraf.sync(outputFilePath);
            });

            describe('Variant #1: `--advertisement` option is not set (enabled by default)', () => {
                let isAdvertisementShown: boolean;

                beforeEach(async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputFilePath
                    ]);

                    isAdvertisementShown = isAdvertisementLogged();
                });

                it('should show the advertisement message', () => {
                    assert.isTrue(isAdvertisementShown);
                });
            });

            describe('Variant #2: `--advertisement` option is set to `true`', () => {
                let isAdvertisementShown: boolean;

                beforeEach(async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputFilePath,
                        '--advertisement',
                        'true'
                    ]);

                    isAdvertisementShown = isAdvertisementLogged();
                });

                it('should show the advertisement message', () => {
                    assert.isTrue(isAdvertisementShown);
                });
            });

            describe('Variant #3: `--advertisement` option is set to `false`', () => {
                let isAdvertisementShown: boolean;

                beforeEach(async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputFilePath,
                        '--advertisement',
                        'false'
                    ]);

                    isAdvertisementShown = isAdvertisementLogged();
                });

                it('should not show the advertisement message', () => {
                    assert.isFalse(isAdvertisementShown);
                });
            });
        });

        describe('`--pro-api-token` option', () => {
            let fetchStub: sinon.SinonStub;
            let proApiFilePath: string;

            before(async () => {
                proApiFilePath = path.join(outputDirName, 'pro-api-test.js');
                fs.writeFileSync(proApiFilePath, 'const test = 1;');
            });

            afterEach(() => {
                if (fetchStub) {
                    fetchStub.restore();
                }
            });

            after(() => {
                if (fs.existsSync(proApiFilePath)) {
                    fs.unlinkSync(proApiFilePath);
                }
            });

            describe('Variant #1: Pro API token with vmObfuscation', () => {
                it('should use Pro API when --pro-api-token and --vm-obfuscation are provided', async () => {
                    const mockResponse = {
                        ok: true,
                        status: 200,
                        text: async () => JSON.stringify({ type: 'result', code: 'var obfuscated=1;', sourceMap: '' })
                    } as Response;

                    fetchStub = sinon.stub(global, 'fetch').resolves(mockResponse);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        proApiFilePath,
                        '--output',
                        path.join(outputDirName, 'pro-api-output.js'),
                        '--pro-api-token',
                        'test-token-123',
                        '--vm-obfuscation',
                        'true'
                    ]);

                    // Wait for async operations
                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.isTrue(fetchStub.called, 'fetch should be called for Pro API');
                    const calledUrl = fetchStub.firstCall?.args[0];
                    assert.include(calledUrl, 'obfuscator.io/api/v1');
                });
            });

            describe('Variant #2: Pro API token with parseHtml', () => {
                it('should use Pro API when --pro-api-token and --parse-html are provided', async () => {
                    const mockResponse = {
                        ok: true,
                        status: 200,
                        text: async () => JSON.stringify({ type: 'result', code: 'var obfuscated=1;', sourceMap: '' })
                    } as Response;

                    fetchStub = sinon.stub(global, 'fetch').resolves(mockResponse);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        proApiFilePath,
                        '--output',
                        path.join(outputDirName, 'pro-api-output2.js'),
                        '--pro-api-token',
                        'test-token-123',
                        '--parse-html',
                        'true'
                    ]);

                    // Wait for async operations
                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.isTrue(fetchStub.called, 'fetch should be called for Pro API');
                });
            });

            describe('Variant #3: Pro API token with version', () => {
                it('should pass version to Pro API URL when --pro-api-version is provided', async () => {
                    const mockResponse = {
                        ok: true,
                        status: 200,
                        text: async () => JSON.stringify({ type: 'result', code: 'var obfuscated=1;', sourceMap: '' })
                    } as Response;

                    fetchStub = sinon.stub(global, 'fetch').resolves(mockResponse);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        proApiFilePath,
                        '--output',
                        path.join(outputDirName, 'pro-api-output3.js'),
                        '--pro-api-token',
                        'test-token-123',
                        '--pro-api-version',
                        '5.0.0-beta.20',
                        '--vm-obfuscation',
                        'true'
                    ]);

                    // Wait for async operations
                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.isTrue(fetchStub.called, 'fetch should be called for Pro API');
                    const calledUrl = fetchStub.firstCall?.args[0];
                    assert.include(calledUrl, 'version=5.0.0-beta.20');
                });
            });

            describe('Variant #4: Pro API token without Pro features falls back to local obfuscation', () => {
                it('should obfuscate locally when --pro-api-token is provided but no Pro features enabled', async () => {
                    const outputPath = path.join(outputDirName, 'local-output.js');

                    fetchStub = sinon.stub(global, 'fetch');

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        proApiFilePath,
                        '--output',
                        outputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--compact',
                        'true'
                    ]);

                    assert.isFalse(fetchStub.called, 'Pro API should not be called without Pro features');
                    assert.isTrue(fs.existsSync(outputPath), 'output file should be written locally');
                    assert.isNotEmpty(fs.readFileSync(outputPath, 'utf8'));

                    if (fs.existsSync(outputPath)) {
                        fs.unlinkSync(outputPath);
                    }
                });
            });

            describe('Variant #5: `--identifier-names-cache-path` option', () => {
                const identifierNamesCachePath: string = path.join(
                    outputDirName,
                    'pro-api-identifier-names-cache.json'
                );
                const proApiOutputPath: string = path.join(outputDirName, 'pro-api-output5.js');

                const obfuscateWithProApiAndCache = (): Promise<void> =>
                    JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        proApiFilePath,
                        '--output',
                        proApiOutputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--vm-obfuscation',
                        'true',
                        '--rename-globals',
                        'true',
                        '--identifier-names-cache-path',
                        identifierNamesCachePath
                    ]);

                afterEach(() => {
                    [identifierNamesCachePath, proApiOutputPath].forEach((filePath: string) => {
                        if (fs.existsSync(filePath)) {
                            fs.unlinkSync(filePath);
                        }
                    });
                });

                it('should send the cache file contents and write the cache returned by the API', async () => {
                    const identifierNamesCacheFromFile = {
                        globalIdentifiers: { fromPreviousFile: '_0x4d5e6f' },
                        propertyIdentifiers: {}
                    };
                    const identifierNamesCacheFromApi = {
                        globalIdentifiers: { fromPreviousFile: '_0x4d5e6f', test: '_0x1a2b3c' },
                        propertyIdentifiers: {}
                    };

                    fs.writeFileSync(identifierNamesCachePath, JSON.stringify(identifierNamesCacheFromFile));

                    fetchStub = sinon.stub(global, 'fetch').resolves({
                        ok: true,
                        status: 200,
                        text: async () =>
                            JSON.stringify({
                                type: 'result',
                                code: 'var obfuscated=1;',
                                identifierNamesCache: identifierNamesCacheFromApi
                            })
                    } as Response);

                    await obfuscateWithProApiAndCache();

                    const sentOptions = JSON.parse(fetchStub.firstCall.args[1].body).options;

                    assert.deepEqual(sentOptions.identifierNamesCache, identifierNamesCacheFromFile);
                    assert.deepEqual(
                        JSON.parse(fs.readFileSync(identifierNamesCachePath, 'utf8')),
                        identifierNamesCacheFromApi
                    );
                });

                it('should leave the cache file unchanged when the API returns no cache', async () => {
                    fs.writeFileSync(identifierNamesCachePath, '');

                    fetchStub = sinon.stub(global, 'fetch').resolves({
                        ok: true,
                        status: 200,
                        text: async () => JSON.stringify({ type: 'result', code: 'var obfuscated=1;' })
                    } as Response);

                    await obfuscateWithProApiAndCache();

                    assert.strictEqual(fs.readFileSync(identifierNamesCachePath, 'utf8'), '');
                });
            });
        });

        describe('Pro options without `--pro-api-token`', () => {
            const hintFragment: string = 'need an obfuscator.io API key';

            let consoleLogSpy: sinon.SinonSpy<any, void>, fetchStub: sinon.SinonStub;

            const hintCalls = (): string[] =>
                consoleLogSpy
                    .getCalls()
                    .map((call) => String(call.args[0]))
                    .filter((message) => message.includes(hintFragment));

            beforeEach(() => {
                consoleLogSpy = sinon.spy(console, 'log');
                fetchStub = sinon.stub(global, 'fetch');
            });

            afterEach(() => {
                consoleLogSpy.restore();
                fetchStub.restore();
            });

            describe('Variant #1: a single file with `--vm-obfuscation`', () => {
                const outputPath: string = path.join(outputDirName, 'missing-token-output.js');

                afterEach(() => {
                    rimraf.sync(outputPath);
                });

                it('should obfuscate locally and say once where to get a key', async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputPath,
                        '--vm-obfuscation',
                        'true'
                    ]);

                    assert.isFalse(fetchStub.called, 'the Pro API is not called without a token');
                    assert.isTrue(fs.existsSync(outputPath), 'the file is still obfuscated locally');
                    assert.lengthOf(hintCalls(), 1);
                    assert.include(hintCalls()[0], '--pro-api-token');
                    assert.include(hintCalls()[0], 'https://obfuscator.io/pricing?utm_source=javascript-obfuscator');
                });
            });

            describe('Variant #2: a directory with `--vm-obfuscation`', () => {
                const directoryPath: string = path.join(fixturesDirName, 'directory-obfuscation');

                afterEach(() => {
                    rimraf.sync(path.join(directoryPath, 'foo-obfuscated.js'));
                    rimraf.sync(path.join(directoryPath, 'bar-obfuscated.js'));
                });

                it('should say it once for the whole run', async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        directoryPath,
                        '--vm-obfuscation',
                        'true'
                    ]);

                    assert.lengthOf(hintCalls(), 1);
                });
            });

            describe('Variant #3: no Pro option', () => {
                const outputPath: string = path.join(outputDirName, 'no-pro-option-output.js');

                afterEach(() => {
                    rimraf.sync(outputPath);
                });

                it('should not mention a key', async () => {
                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        fixtureFilePath,
                        '--output',
                        outputPath,
                        '--compact',
                        'true'
                    ]);

                    assert.lengthOf(hintCalls(), 0);
                });
            });
        });

        describe('`--pro-api-token` with a preset the local obfuscator cannot expand', () => {
            const PRESETS_URL = 'https://obfuscator.io/api/v1/presets/';
            const OBFUSCATE_URL = 'https://obfuscator.io/api/v1/obfuscate';

            let fetchStub: sinon.SinonStub;
            let presetFilePath: string;
            let presetDirPath: string;
            let configFilePath: string;

            /**
             * Answers the presets endpoint with a saved preset (or 404) and the
             * obfuscate endpoint with a fixed result; returns the request log.
             */
            const stubEndpoints = (presetOptions: object | null) => {
                const calls: { url: string; options: object | undefined }[] = [];

                fetchStub = sinon.stub(global, 'fetch').callsFake(async (url: unknown, init?: RequestInit) => {
                    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;

                    calls.push({ url: String(url), options: body?.options });

                    if (String(url).startsWith(PRESETS_URL)) {
                        return {
                            ok: presetOptions !== null,
                            status: presetOptions !== null ? 200 : 404,
                            text: async () =>
                                JSON.stringify(
                                    presetOptions !== null
                                        ? { alias: 'production', name: 'Production', description: null, options: presetOptions, updatedAt: '' }
                                        : { error: 'Preset not found' }
                                )
                        } as Response;
                    }

                    return {
                        ok: true,
                        status: 200,
                        text: async () => JSON.stringify({ type: 'result', code: 'var obfuscated=1;', sourceMap: '' })
                    } as Response;
                });

                return calls;
            };

            before(() => {
                presetFilePath = path.join(outputDirName, 'preset-test.js');
                fs.writeFileSync(presetFilePath, 'function f() { const a = 1; return a; }');

                presetDirPath = path.join(outputDirName, 'preset-dir');
                fs.mkdirSync(presetDirPath, { recursive: true });
                fs.writeFileSync(path.join(presetDirPath, 'one.js'), 'const one = 1;');
                fs.writeFileSync(path.join(presetDirPath, 'two.js'), 'const two = 2;');

                configFilePath = path.join(outputDirName, 'preset-config.json');
                fs.writeFileSync(configFilePath, JSON.stringify({ optionsPreset: 'vm-default', target: 'browser' }));
            });

            afterEach(() => {
                if (fetchStub) {
                    fetchStub.restore();
                }
            });

            after(() => {
                fs.rmSync(presetFilePath, { force: true });
                fs.rmSync(presetDirPath, { recursive: true, force: true });
                fs.rmSync(configFilePath, { force: true });
            });

            describe('Variant #1: custom preset alias', () => {
                it('should fetch the preset and obfuscate through the Pro API with its options', async () => {
                    const outputPath = path.join(outputDirName, 'preset-output1.js');
                    const calls = stubEndpoints({ vmObfuscation: true, optionsPreset: 'vm-default', compact: false });

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        presetFilePath,
                        '--output',
                        outputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--options-preset',
                        'production',
                        '--compact',
                        'true'
                    ]);

                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.deepEqual(
                        calls.map((call) => call.url),
                        [`${PRESETS_URL}production`, OBFUSCATE_URL]
                    );
                    // Preset as the base, the CLI flag on top, the alias itself gone.
                    const sent = calls[1].options as Record<string, unknown>;
                    assert.strictEqual(sent.vmObfuscation, true);
                    assert.strictEqual(sent.optionsPreset, 'vm-default');
                    assert.strictEqual(sent.compact, true);
                    assert.strictEqual(fs.readFileSync(outputPath, 'utf8'), 'var obfuscated=1;');

                    fs.rmSync(outputPath, { force: true });
                });
            });

            describe('Variant #2: VM preset name from a config file', () => {
                it('should send the name to the Pro API instead of failing to expand it locally', async () => {
                    const outputPath = path.join(outputDirName, 'preset-output2.js');
                    const calls = stubEndpoints(null);

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        presetFilePath,
                        '--output',
                        outputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--config',
                        configFilePath
                    ]);

                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.deepEqual(
                        calls.map((call) => call.url),
                        [OBFUSCATE_URL]
                    );
                    const sent = calls[0].options as Record<string, unknown>;
                    assert.strictEqual(sent.optionsPreset, 'vm-default');
                    assert.strictEqual(sent.target, 'browser');

                    fs.rmSync(outputPath, { force: true });
                });
            });

            describe('Variant #3: custom preset without Pro features', () => {
                it('should obfuscate locally with the fetched options', async () => {
                    const outputPath = path.join(outputDirName, 'preset-output3.js');
                    const calls = stubEndpoints({ compact: false, optionsPreset: 'default' });

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        presetFilePath,
                        '--output',
                        outputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--options-preset',
                        'production'
                    ]);

                    await new Promise((resolve) => setTimeout(resolve, 100));

                    assert.deepEqual(
                        calls.map((call) => call.url),
                        [`${PRESETS_URL}production`]
                    );
                    // Non-compact local output: the function body spans lines.
                    assert.include(fs.readFileSync(outputPath, 'utf8'), '\n');

                    fs.rmSync(outputPath, { force: true });
                });
            });

            describe('Variant #4: directory input', () => {
                it('should fetch the preset once for the whole run', async () => {
                    const outputPath = path.join(outputDirName, 'preset-dir-output');
                    const calls = stubEndpoints({ vmObfuscation: true });

                    await JavaScriptObfuscatorCLI.obfuscate([
                        'node',
                        'javascript-obfuscator',
                        presetDirPath,
                        '--output',
                        outputPath,
                        '--pro-api-token',
                        'test-token-123',
                        '--options-preset',
                        'production'
                    ]);

                    await new Promise((resolve) => setTimeout(resolve, 100));

                    const presetCalls = calls.filter((call) => call.url.startsWith(PRESETS_URL));
                    const obfuscateCalls = calls.filter((call) => call.url === OBFUSCATE_URL);

                    assert.lengthOf(presetCalls, 1);
                    assert.lengthOf(obfuscateCalls, 2);

                    fs.rmSync(outputPath, { recursive: true, force: true });
                });
            });

            describe('Variant #5: unknown custom preset', () => {
                it('should fail with the 404 message', async () => {
                    const outputPath = path.join(outputDirName, 'preset-output5.js');

                    stubEndpoints(null);

                    let error: Error | undefined;

                    try {
                        await JavaScriptObfuscatorCLI.obfuscate([
                            'node',
                            'javascript-obfuscator',
                            presetFilePath,
                            '--output',
                            outputPath,
                            '--pro-api-token',
                            'test-token-123',
                            '--options-preset',
                            'prodction'
                        ]);
                    } catch (caught) {
                        error = caught as Error;
                    }

                    assert.instanceOf(error, ApiError);
                    assert.include(error!.message, 'prodction');
                    assert.isFalse(fs.existsSync(outputPath));
                });
            });
        });

        describe('hasProFeatures static method', () => {
            it('should return true for vmObfuscation', () => {
                assert.isTrue(ProApiClient.hasProFeatures({ vmObfuscation: true }));
            });

            it('should return true for parseHtml', () => {
                assert.isTrue(ProApiClient.hasProFeatures({ parseHtml: true }));
            });

            it('should return false for no Pro features', () => {
                assert.isFalse(ProApiClient.hasProFeatures({ compact: true }));
            });
        });

        /**
         * https://github.com/javascript-obfuscator/javascript-obfuscator/issues/1236
         */
        describe('`--options-preset` should apply preset options that are not explicitly set via CLI', () => {
            const longStringFixturePath: string = path.join(fixturesDirName, 'sample-long-string.js');

            let obfuscatedCode: string;

            before(async () => {
                await JavaScriptObfuscatorCLI.obfuscate([
                    'node',
                    'javascript-obfuscator',
                    longStringFixturePath,
                    '--output',
                    outputFilePath,
                    '--options-preset',
                    'medium-obfuscation',
                    '--string-array',
                    'false',
                    '--dead-code-injection',
                    'false',
                    '--control-flow-flattening',
                    'false',
                    '--self-defending',
                    'false',
                    '--debug-protection',
                    'false',
                    '--disable-console-output',
                    'false',
                    '--seed',
                    '1'
                ]);

                obfuscatedCode = fs.readFileSync(outputFilePath, 'utf8');
            });

            it('should apply `splitStrings` from preset without explicit `--split-strings` flag', () => {
                assert.match(obfuscatedCode, /'.+'\s*\+\s*'.+'\s*\+\s*'.+'/);
            });

            after(() => {
                fs.unlinkSync(outputFilePath);
            });
        });

        after(() => {
            rimraf.sync(outputDirName);
        });
    });
});
