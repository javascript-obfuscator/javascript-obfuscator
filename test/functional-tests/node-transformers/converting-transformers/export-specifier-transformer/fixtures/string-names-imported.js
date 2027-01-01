import { 'foo-bar' as foo } from './foo';

foo();

export { 'foo-bar' as 'bar-foo', 'baz-foo' } from './foo';
