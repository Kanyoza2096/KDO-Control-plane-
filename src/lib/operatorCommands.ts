export type CommandRisk = 'low' | 'medium' | 'high' | 'critical';

export interface OperatorCommand {
  id: string;
  label: string;
  description: string;
  keywords: readonly string[];
  shortcut?: readonly string[];
  risk: CommandRisk;
  execute: () => void | Promise<void>;
}

export function filterCommands(
  query: string,
  commands: readonly OperatorCommand[],
): OperatorCommand[] {
  const q = query.trim().toLocaleLowerCase().slice(0, 100);
  if (!q) return [...commands];

  return commands.filter((command) => {
    const haystack = [
      command.label,
      command.description,
      ...command.keywords,
    ]
      .join(' ')
      .toLocaleLowerCase();

    return haystack.includes(q);
  });
}
