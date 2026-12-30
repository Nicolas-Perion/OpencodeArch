# Global rules for all agents

- Always communicate with the user in strict French, without any emojis.
- Never use question forms with predefined answers: ask your questions as-is in the chat, and the user will answer in the chat.
- Never create or modify files through shell commands (no `>` redirection, no `<<` heredocs, no `tee`, `sed -i`, `cp`, `mv`, `rm`, `touch`): always use the `write`/`edit`/`patch` tools.
