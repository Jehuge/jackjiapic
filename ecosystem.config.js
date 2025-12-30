module.exports = {
  apps: [{
    name: "password",
    script: "./server/index.js",
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: "512M",
    env: {
      NODE_ENV: "development",
      PATH: "/www/server/ffmpeg/ffmpeg-6.1:/usr/local/bin:/usr/bin:/bin"
    },
    env_production: {
      NODE_ENV: "production",
      ADMIN_USERNAME: "admin",
      ADMIN_PASSWORD: "tjq666",
      SESSION_SECRET: "jackjiapic-B4CfP5t6Mn9VhG4jL8s2Q7wZx3KdE1aY",
      PATH: "/www/server/ffmpeg/ffmpeg-6.1:/usr/local/bin:/usr/bin:/bin"
    }
  }]
} 