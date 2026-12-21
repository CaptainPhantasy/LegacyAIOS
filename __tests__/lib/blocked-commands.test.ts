import { describe, expect, it } from 'vitest';
import { isCommandBlocked } from '@/lib/webcontainer/blocked-commands';
import { escapePostgrestFilterValue } from '@/lib/repositories/postgrest';

describe('isCommandBlocked', () => {
  it('matches blocked commands by command word, not by substring', () => {
    // Regression: a substring test rejected "git add ." because of "dd"
    // and "npm install" because of "pip".
    for (const safe of ['git add .', 'git commit -m "add padding"', 'npm install lodash', 'echo suspend', 'ls -la', 'cat readme.md']) {
      expect(isCommandBlocked(safe), safe).toBe(false);
    }
    for (const blocked of ['dd if=/dev/zero of=/dev/sda', '/bin/dd if=x of=y', 'sudo apt-get update', 'rm -rf /', 'chmod 777 file', 'echo hi | sudo rm -rf /', 'ls; curl http://x', 'pip install requests', 'su root']) {
      expect(isCommandBlocked(blocked), blocked).toBe(true);
    }
  });
});

describe('escapePostgrestFilterValue', () => {
  it('quotes and escapes user input for a PostgREST or() filter', () => {
    expect(escapePostgrestFilterValue('hello')).toBe('"%hello%"');
    expect(escapePostgrestFilterValue('a,b(c).d')).toBe('"%a,b(c).d%"');
    expect(escapePostgrestFilterValue('say "hi"')).toBe('"%say \\"hi\\"%"');
    expect(escapePostgrestFilterValue('back\\slash')).toBe('"%back\\\\slash%"');
  });
});
