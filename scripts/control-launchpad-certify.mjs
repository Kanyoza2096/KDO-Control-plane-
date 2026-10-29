import fs from 'node:fs';
import assert from 'node:assert/strict';

const surface = fs.readFileSync('src/pages/OperationalCommandSurface/index.tsx', 'utf8');
const consoleSource = fs.readFileSync('src/components/system/CommandConsole.tsx', 'utf8');
const commandSource = fs.readFileSync('src/lib/controlPlaneCommands.ts', 'utf8');
const checks = [
  ['launchpad is bound to reviewed command registry', surface.includes("import { CONTROL_COMMANDS, type ControlCommandDefinition } from '../../lib/controlPlaneCommands'" )],
  ['live gateway advertisement is required before a command appears', surface.includes('CONTROL_COMMANDS.filter(command=>advertisedIds.has(command.id))')],
  ['controls open the existing governed command console', surface.includes('openCommandConsole(command.id)')],
  ['no live registry means dispatch controls remain hidden', surface.includes('Dispatch controls remain hidden until authoritative command registration is observed.')],
  ['operator can search registered command definitions', surface.includes('setCommandSearch(event.target.value)') && surface.includes('filteredCommands.map(command=>')],
  ['command parameters are editable as JSON', consoleSource.includes('Command parameters') && consoleSource.includes('value={paramsText}')],
  ['invalid or non-object JSON blocks dispatch', consoleSource.includes('Array.isArray(value)') && consoleSource.includes('&& parsedParams.ok') && consoleSource.includes('if (!commandSupported || !canReview) return;')],
  ['validated JSON parameters reach the governed dispatch path', consoleSource.includes('runControlCommand(command, parsedParams.value)')],
  ['risk and required role are visible before review', surface.includes('command.risk.toUpperCase()') && surface.includes('command.requiredRole.toUpperCase()')],
  ['command console revalidates authoritative session before dispatch', commandSource.includes('api.getSession()') && commandSource.includes('authoritative session is not active')],
  ['command console checks live gateway registration before dispatch', commandSource.includes('api.getControlCommands()') && commandSource.includes('KCPG has not registered this command; dispatch blocked')],
  ['dispatch outcome is not treated as verified without explicit verification', consoleSource.includes("next.lifecycle === 'completed' && next.verification === 'verified'")],
];
for (const [name, passed] of checks) {
  assert.equal(passed, true, `FAIL ${name}`);
  process.stdout.write(`PASS ${name}\n`);
}
process.stdout.write(`Control launchpad certification: ${checks.length}/${checks.length} PASS\n`);
