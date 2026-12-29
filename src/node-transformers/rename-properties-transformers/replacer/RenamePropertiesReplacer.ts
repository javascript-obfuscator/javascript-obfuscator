/* eslint-disable no-console */
import { inject, injectable } from 'inversify';
import { ServiceIdentifiers } from '../../../container/ServiceIdentifiers';

import * as ESTree from 'estree';

import { TIdentifierNamesGeneratorFactory } from '../../../types/container/generators/TIdentifierNamesGeneratorFactory';

import { IIdentifierNamesGenerator } from '../../../interfaces/generators/identifier-names-generators/IIdentifierNamesGenerator';
import { IOptions } from '../../../interfaces/options/IOptions';
import { IPropertyIdentifierNamesCacheStorage } from '../../../interfaces/storages/identifier-names-cache/IPropertyIdentifierNamesCacheStorage';
import { IRenamePropertiesReplacer } from '../../../interfaces/node-transformers/rename-properties-transformers/replacer/IRenamePropertiesReplacer';

// eslint-disable-next-line import/no-internal-modules
import ReservedDomProperties from '../../../constants/ReservedDomProperties.json';

import { NodeGuards } from '../../../node/NodeGuards';
import { NodeFactory } from '../../../node/NodeFactory';

@injectable()
export class RenamePropertiesReplacer implements IRenamePropertiesReplacer {
    /**
     * Properties list taken from `UglifyJS` and `terser`
     * https://github.com/mishoo/UglifyJS/blob/master/tools/domprops.json
     * https://github.com/terser/terser/blob/master/tools/domprops.js
     * Copyright 2012-2018 (c) Mihai Bazon <mihai.bazon@gmail.com>
     *
     * @type {Set<string>}
     */
    private static readonly reservedDomPropertiesList: Set<string> = new Set(ReservedDomProperties);

    /**
     * @type {IIdentifierNamesGenerator}
     */
    private readonly identifierNamesGenerator: IIdentifierNamesGenerator;

    /**
     * @type {Set<string>}
     */
    private readonly excludedPropertyNames: Set<string> = new Set();

    /**
     * Reserved names that are used as property names in the code
     *
     * @type {Set<string>}
     */
    private readonly preservedPropertyNames: Set<string> = new Set();

    /**
     * @type {IPropertyIdentifierNamesCacheStorage}
     */
    private readonly propertyIdentifierNamesCacheStorage: IPropertyIdentifierNamesCacheStorage;

    /**
     * @type {Map<string, string>}
     * @private
     */
    private readonly propertyNamesMap: Map<string, string> = new Map();

    /**
     * @type {IOptions}
     */
    private readonly options: IOptions;

    /**
     * @param {TIdentifierNamesGeneratorFactory} identifierNamesGeneratorFactory
     * @param {IPropertyIdentifierNamesCacheStorage} propertyIdentifierNamesCacheStorage
     * @param {IOptions} options
     */
    public constructor(
        @inject(ServiceIdentifiers.Factory__IIdentifierNamesGenerator)
        identifierNamesGeneratorFactory: TIdentifierNamesGeneratorFactory,
        @inject(ServiceIdentifiers.IPropertyIdentifierNamesCacheStorage)
        propertyIdentifierNamesCacheStorage: IPropertyIdentifierNamesCacheStorage,
        @inject(ServiceIdentifiers.IOptions) options: IOptions
    ) {
        this.identifierNamesGenerator = identifierNamesGeneratorFactory(options);
        this.propertyIdentifierNamesCacheStorage = propertyIdentifierNamesCacheStorage;
        this.options = options;
    }

    /**
     * @param {string} propertyName
     */
    public excludePropertyName(propertyName: string): void {
        this.excludedPropertyNames.add(propertyName);
    }

    /**
     * Prevents generation of a new name that is equal to a name that will not be renamed.
     * Should be called before the first renaming, because such a name can be used after a renamed one
     *
     * @param {string} propertyName
     */
    public preserveReservedPropertyName(propertyName: string): void {
        if (this.isReservedName(propertyName)) {
            this.preservedPropertyNames.add(propertyName);
        }
    }

    /**
     * @param {ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier} node
     * @returns {ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier}
     */
    public replace(node: ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier): ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier {
        if (NodeGuards.isPrivateIdentifierNode(node)) {
            return NodeFactory.privateIdentifierNode(this.replacePropertyName(node.name));
        }

        if (NodeGuards.isIdentifierNode(node)) {
            return NodeFactory.identifierNode(this.replacePropertyName(node.name));
        }

        if (NodeGuards.isLiteralNode(node) && typeof node.value === 'string') {
            return NodeFactory.literalNode(this.replacePropertyName(node.value));
        }

        return node;
    }

    /**
     * @param {ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier} node
     * @returns {ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier}
     */
    public replaceKnown(node: ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier): ESTree.Identifier | ESTree.Literal | ESTree.PrivateIdentifier {
        if (NodeGuards.isPrivateIdentifierNode(node)) {
            const knownPropertyName: string | undefined = this.getKnownPropertyName(node.name);

            return knownPropertyName !== undefined ? NodeFactory.privateIdentifierNode(knownPropertyName) : node;
        }

        if (NodeGuards.isIdentifierNode(node)) {
            const knownPropertyName: string | undefined = this.getKnownPropertyName(node.name);

            return knownPropertyName !== undefined ? NodeFactory.identifierNode(knownPropertyName) : node;
        }

        if (NodeGuards.isLiteralNode(node) && typeof node.value === 'string') {
            const knownPropertyName: string | undefined = this.getKnownPropertyName(node.value);

            return knownPropertyName !== undefined ? NodeFactory.literalNode(knownPropertyName) : node;
        }

        return node;
    }

    /**
     * @param {string} propertyName
     * @returns {string | undefined}
     * @private
     */
    private getKnownPropertyName(propertyName: string): string | undefined {
        if (this.options.identifierNamesCache) {
            const cachedPropertyName: string | undefined = this.propertyIdentifierNamesCacheStorage.get(propertyName);

            if (cachedPropertyName !== undefined) {
                return cachedPropertyName;
            }
        }

        return this.propertyNamesMap.get(propertyName);
    }

    /**
     * @param {string} propertyName
     * @returns {string}
     * @private
     */
    private replacePropertyName(propertyName: string): string {
        if (this.isReservedName(propertyName)) {
            this.identifierNamesGenerator.preserveName(propertyName);

            return propertyName;
        }

        let renamedPropertyName: string | null = this.options.identifierNamesCache
            ? (this.propertyIdentifierNamesCacheStorage.get(propertyName) ?? null)
            : null;

        renamedPropertyName = renamedPropertyName ?? this.propertyNamesMap.get(propertyName) ?? null;

        if (renamedPropertyName !== null) {
            return renamedPropertyName;
        }

        do {
            renamedPropertyName = this.identifierNamesGenerator.generateNext();
        } while (
            this.preservedPropertyNames.has(renamedPropertyName) ||
            this.excludedPropertyNames.has(renamedPropertyName)
        );

        this.propertyNamesMap.set(propertyName, renamedPropertyName);

        if (this.options.identifierNamesCache) {
            this.propertyIdentifierNamesCacheStorage.set(propertyName, renamedPropertyName);
        }

        return renamedPropertyName;
    }

    /**
     * @param {string} name
     * @returns {boolean}
     */
    private isReservedName(name: string): boolean {
        return this.isExcludedName(name) || this.isReservedOptionName(name) || this.isReservedDomPropertyName(name);
    }

    /**
     * @param {string} name
     * @returns {boolean}
     */
    private isExcludedName(name: string): boolean {
        return this.excludedPropertyNames.has(name);
    }

    /**
     * @param {string} name
     * @returns {boolean}
     */
    private isReservedOptionName(name: string): boolean {
        if (!this.options.reservedNames.length) {
            return false;
        }

        return this.options.reservedNames.some((reservedName: string) => {
            return new RegExp(reservedName, 'g').exec(name) !== null;
        });
    }

    /**
     * @param {string} name
     * @returns {boolean}
     */
    private isReservedDomPropertyName(name: string): boolean {
        return RenamePropertiesReplacer.reservedDomPropertiesList.has(name);
    }
}
