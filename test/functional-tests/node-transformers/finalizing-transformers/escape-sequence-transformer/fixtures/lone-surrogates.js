(function () {
    const loneSurrogates = new RegExp('[\uD800-\uDFFF]');
    const string = 'x\uDC00y';

    return loneSurrogates.test('\uD83D') + '|' + string.charCodeAt(1).toString(16);
})();
