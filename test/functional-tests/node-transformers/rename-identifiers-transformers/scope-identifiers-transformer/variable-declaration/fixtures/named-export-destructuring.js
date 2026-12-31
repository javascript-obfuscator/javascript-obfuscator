const slice = { actions: { increment: 1, decrement: { by: 2 }, extra: 3 }, items: [4, 5] };

export const { increment, decrement: { by = 1 }, ...others } = slice.actions;
export const [first, ...rest] = slice.items;
