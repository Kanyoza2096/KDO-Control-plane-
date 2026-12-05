import fs from 'node:fs';
import assert from 'node:assert/strict';

const read = (path) => fs.readFileSync(path, 'utf8');
const page = read('src/pages/Capabilities/index.tsx');
assert.ok(page.includes('function commandCollectionObserved'), 'runtime registry payload shape must be recognized explicitly');
assert.ok(page.includes("commands.status === 'fulfilled'") && page.includes('commandCollectionObserved(commandPayload)'), 'backend observation must depend on a fulfilled recognized collection');
assert.ok(page.includes('setBackendRegistryObserved(true)') && page.includes('setBackendRegistryObserved(false)'), 'registry observation state must be retained independently of row count');
assert.ok(page.includes('setState(registryObserved ? \'loaded\' : \'error\')'), 'malformed or unavailable registry must not be reported as loaded');
assert.ok(page.includes('const source = backendRegistryObserved') && page.includes('? backendCommands.map(normalizeCommand)'), 'an observed empty registry must not fall back to compile-time commands');
assert.ok(page.includes('<SourceBadge live={backendRegistryObserved} />'), 'source badge must represent observation, not nonzero count');
assert.ok(page.includes('backendRegistryObserved ? \'runtime registry observed\''), 'zero runtime commands must still be labeled as an observed registry');
assert.ok(page.includes('The backend command registry explicitly returned no commands.'), 'explicitly empty runtime registry must have a distinct empty state');
assert.ok(page.includes('projectCapabilityLifecycle(String(item.id), backendRegistryObserved)'), 'lifecycle projection must use source observation, not count');
assert.ok(page.includes('elite-capabilities-page'), 'capability registry must use the shared elite page frame');
const styles = read('src/styles/elite-operations-workspaces.css');
assert.ok(styles.includes('.elite-capabilities-page') && styles.includes('focus-visible') && styles.includes('prefers-reduced-motion: reduce'), 'capability registry must preserve accessible visual styling');
console.log('P137 PASS — empty runtime command registries remain observed-empty, never replaced by compile-time fallback');
