let id = 0;
const tag = () => ++id;

const updates = { id: ++id, child: { id: ++id }, last: ++id };
const assignments = { id: id = 10, child: { id: id = 20 }, last: id };
const tags = { id: tag``, child: { id: tag`` }, last: tag`` };
const methods = { increment: () => id++, child: { decrement: () => id-- } };

return JSON.stringify([updates, assignments, tags, methods.increment(), methods.child.decrement()]);
