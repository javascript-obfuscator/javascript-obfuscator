const user = null;
const callback = null;
const size = 1;
const cached = { name: 'cached' };
const results = [];

let assigned = cached;
let name = 'unset';

assigned ||= { name: user.name };

if (cached.missing)
    name = { name: user.name };

const { nickname = { name: user.name } } = { nickname: 'nick' };

results.push(
    size > 1 ? { name: user.name } : { name: 'one' },
    size === 1 ? { name: 'one' } : { name: undeclared },
    cached.missing && { name: user.name },
    cached || { name: user.name },
    cached ?? { name: user.name },
    callback?.({ name: user.name }),
    assigned,
    name,
    nickname
);

return JSON.stringify(results);
