const fs = require('fs');
let content = fs.readFileSync('public/js/views/returns.js', 'utf8');

content = content.replace(
  "const history = data.history || data.movements || [];",
  "const history = data.events || data.history || data.movements || [];"
);

content = content.replace(
  "{ key: 'type', label: 'Event', render: (h) => U.humanise(h.type || h.event || '') },",
  "{ key: 'type', label: 'Event', render: (h) => U.humanise(h.event_type || h.type || h.event || '') },\n                { key: 'actor', label: 'By', render: (h) => h.actor_name || 'System' },"
);

fs.writeFileSync('public/js/views/returns.js', content, 'utf8');
