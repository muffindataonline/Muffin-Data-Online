export function fakeSmtp({ replies = [
  "250-synthetic host\r\n250 AUTH PLAIN\r\n", "235 OK\r\n", "250 OK\r\n",
  "250 OK\r\n", "354 Go ahead\r\n", "250 Accepted\r\n", "221 Goodbye\r\n",
], opened = Promise.resolve() } = {}) {
  const sent = [];
  const encoder = new TextEncoder();
  let read;
  let complete = false;
  const push = (line) => {
    // Split the reply code and the CRLF delimiter across chunks.
    read.enqueue(encoder.encode(line.slice(0, 2)));
    read.enqueue(encoder.encode(line.slice(2, -1)));
    read.enqueue(encoder.encode(line.slice(-1)));
  };
  const readable = new ReadableStream({
    start(controller) {
      read = controller;
      push("220 Synthetic SMTP\r\n");
    },
  });
  const writable = new WritableStream({
    write(value) {
      const index = sent.length;
      sent.push(new TextDecoder().decode(value));
      if (replies[index]) push(replies[index]);
      else if (replies[index] === null) {
        read.close();
        complete = true;
      }
    },
  });
  return { sent, socket: {
    opened, closed: Promise.resolve(), readable, writable,
    async close() { if (!complete) { read.close(); complete = true; } },
  } };
}
