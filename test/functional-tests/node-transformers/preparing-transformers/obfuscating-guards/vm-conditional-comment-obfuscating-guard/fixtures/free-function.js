function regularFunction() {
    var regularLocal = 'not-virtualized';
    return regularLocal;
}

/* javascript-obfuscator:vm */
function sensitiveFunction() {
    var secretLocal = 'secret-value';
    return secretLocal;
}
