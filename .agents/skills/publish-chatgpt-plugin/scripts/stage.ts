import { join } from 'node:path';
import { toolkitPathsFor } from '../../../../apps/cli/src/infra/ai-toolkit-installers';
import { prepareWebToolkit } from '../../../../apps/cli/src/infra/ai-toolkit-web';

const [home, expectedBuild] = process.argv.slice(2);
if (!home) throw new Error('Run package_plugin.py from the publishing skill.');
const row = await prepareWebToolkit(
  join(process.cwd(), 'ai-toolkit'),
  toolkitPathsFor('desktop', home),
  expectedBuild,
);
console.log(JSON.stringify(row));
