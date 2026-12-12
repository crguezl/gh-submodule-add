const shell = require('shelljs');

shell.which = (name) => ['gh', 'git'].includes(name) ? name : null;
shell.exec = (command) => {
  let stdout;
  if (command === 'gh browse -n --repo example/sample') {
    stdout = 'https://github.com/example/sample\n';
  } else if (command === "gh config get 'current-org'") {
    stdout = '';
  } else if (command.startsWith('gh api graphql ') &&
             command.includes('organization(login: "example")') &&
             command.includes('repository(name: "sample")')) {
    stdout = JSON.stringify({
      data: { sample: { repository: { refs: { edges: [{}] } } } }
    });
  } else {
    throw new Error(`Unexpected shell command: ${command}`);
  }
  return { code: 0, stdout, stderr: '' };
};
