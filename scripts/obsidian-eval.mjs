// Evaluates a JavaScript expression in the running Obsidian and prints the
// result, then the errors and messages of this plugin from the console.
// Obsidian must run with --remote-debugging-port (see README.md, Ladění).
//
//   node scripts/obsidian-eval.mjs 'app.plugins.plugins["wiki-with-src"]?.manifest.version'

const port = process.env.OBSIDIAN_DEBUG_PORT ?? '9222';
const expression = process.argv[2];
if (!expression) {
	console.error('Usage: node scripts/obsidian-eval.mjs <expression>');
	process.exit(2);
}

let targets;
try {
	targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
} catch {
	console.error(
		`Obsidian is not listening on port ${port}. Start it with --remote-debugging-port=${port}.`,
	);
	process.exit(2);
}
const page = targets.find((target) => target.type === 'page');
const socket = new WebSocket(page.webSocketDebuggerUrl);

let lastId = 0;
const pending = new Map();
const messages = [];
socket.onmessage = ({ data }) => {
	const message = JSON.parse(data);
	pending.get(message.id)?.(message);
	// Runtime.enable replays the messages logged before we connected.
	if (message.method === 'Runtime.consoleAPICalled') {
		const { type, args } = message.params;
		const text = args.map((arg) => arg.value ?? arg.description).join(' ');
		messages.push(`[${type}] ${text}`);
	}
	if (message.method === 'Runtime.exceptionThrown') {
		const details = message.params.exceptionDetails;
		messages.push(
			`[exception] ${details.exception?.description ?? details.text}`,
		);
	}
};
const send = (method, params = {}) =>
	new Promise((resolve) => {
		pending.set(++lastId, resolve);
		socket.send(JSON.stringify({ id: lastId, method, params }));
	});

await new Promise((resolve) => (socket.onopen = resolve));
await send('Runtime.enable');
const { result } = await send('Runtime.evaluate', {
	expression,
	returnByValue: true,
	awaitPromise: true,
});
// Let the replayed console messages arrive.
await new Promise((resolve) => setTimeout(resolve, 300));
socket.close();

if (result.exceptionDetails) {
	console.log(result.exceptionDetails.exception?.description);
} else {
	console.log(JSON.stringify(result.result.value, null, 1));
}
const relevant = messages.filter((text) =>
	/wiki-with-src|error|exception/i.test(text),
);
console.log(
	`--- console: ${messages.length} messages, ${relevant.length} errors or from this plugin`,
);
for (const text of relevant.slice(-30)) console.log(text);
process.exit(result.exceptionDetails ? 1 : 0);
