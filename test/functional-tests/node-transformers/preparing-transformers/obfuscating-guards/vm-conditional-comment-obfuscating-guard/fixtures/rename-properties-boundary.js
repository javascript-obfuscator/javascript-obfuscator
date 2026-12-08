var obj = { sharedProp: 1 };

obj.sharedProp;

/* javascript-obfuscator:vm */
function sensitiveFunction() {
    return obj.sharedProp + obj.insideOnly;
}
