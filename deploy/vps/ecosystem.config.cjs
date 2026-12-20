// pm2 config for running the full Next.js app (admin + API) on the VPS.
// The server listens on 127.0.0.1 only: the agent on the same VPS calls
// http://127.0.0.1:3000/api/external/*, and nothing is exposed publicly.
//
//   pm2 start deploy/vps/ecosystem.config.cjs
//   pm2 save && pm2 startup   # restart automatically after a reboot
module.exports = {
  apps: [
    {
      name: 'foodmo-api',
      cwd: __dirname + '/../..',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -H 127.0.0.1 -p 3000',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '1G',
      autorestart: true,
    },
  ],
};
