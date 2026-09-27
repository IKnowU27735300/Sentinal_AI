#!/usr/bin/env node

import { Command } from 'commander';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { validateConfigFile } from '../schemas/validate.js';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const program = new Command();

program
  .name('sentinel')
  .description('Sentinel AI - Server Maintenance Agent CLI')
  .version('1.0.0');

program
  .command('config:validate <file>')
  .description('Validate server-config.yaml against schema')
  .action((file: string) => {
    const result = validateConfigFile(file);
    if (result.valid) {
      console.log('✓ Configuration is valid');
      process.exit(0);
    } else {
      console.error('✗ Configuration validation failed:');
      for (const err of result.errors || []) {
        console.error(`  ${err.field}: ${err.message}`);
      }
      process.exit(1);
    }
  });

program
  .command('config:push <file>')
  .description('Push configuration to Sentinel API')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .action(async (file: string, options) => {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const config = yaml.load(content);
      
      const response = await fetch(`${options.url}/api/config`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      
      if (response.ok) {
        console.log('✓ Configuration pushed successfully');
      } else {
        const error = await response.json();
        console.error('✗ Push failed:', error.error);
        process.exit(1);
      }
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('config:pull')
  .description('Pull configuration from Sentinel API')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .option('-o, --output <file>', 'Output file', 'server-config.yaml')
  .action(async (options) => {
    try {
      const response = await fetch(`${options.url}/api/config`);
      if (response.ok) {
        const config = await response.json();
        // Convert frontend format back to YAML
        const yamlConfig = {
          project_name: config.projectName,
          server_timezone: config.maintenanceWindow?.timezone,
          maintenance_window: {
            days: config.maintenanceWindow?.days,
            start_time: config.maintenanceWindow?.startTime,
            end_time: config.maintenanceWindow?.endTime,
          },
          services: config.services?.map((s: any) => ({
            name: s.name,
            type: s.type,
            container_name: s.containerName,
            health_check: s.healthCheck,
            host: s.host,
            port: s.port,
            username: s.username,
          })),
          notifications: {
            method: config.notifications?.channel,
            contact: config.notifications?.destination,
            notify_on_warning: config.notifications?.notifyOnWarning,
          },
          security: {
            allow_auto_remediation: Object.values(config.autoRemediation || {}).some(Boolean),
            allowed_actions: Object.entries(config.autoRemediation || {})
              .filter(([_, v]) => v)
              .map(([k]) => k.replace(/([A-Z])/g, '_$1').toLowerCase()),
            ssh_key_path: config.sshKeyPath,
          },
        };
        
        fs.writeFileSync(options.output, yaml.dump(yamlConfig, { indent: 2, lineWidth: -1 }));
        console.log(`✓ Configuration pulled to ${options.output}`);
      } else {
        console.error('✗ Pull failed');
        process.exit(1);
      }
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('health:check <target>')
  .description('Run a health check against a target')
  .option('-t, --type <type>', 'Check type (http, tcp, postgres, redis)', 'http')
  .option('--timeout <ms>', 'Timeout in ms', '5000')
  .action(async (target: string, options) => {
    try {
      const response = await fetch(`http://localhost:3001/api/health/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: options.type,
          target,
          timeout: parseInt(options.timeout, 10),
        }),
      });
      
      const result = await response.json();
      console.log(JSON.stringify(result, null, 2));
      
      if (!result.healthy) {
        process.exit(1);
      }
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('health:batch <file>')
  .description('Run batch health checks from JSON file')
  .action(async (file: string) => {
    try {
      const content = fs.readFileSync(file, 'utf-8');
      const { checks } = JSON.parse(content);
      
      const response = await fetch(`http://localhost:3001/api/health/check/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checks }),
      });
      
      const results = await response.json();
      console.log(JSON.stringify(results, null, 2));
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('incidents:list')
  .description('List active incidents')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .option('--status <status>', 'Filter by status')
  .action(async (options) => {
    try {
      const url = new URL(`${options.url}/api/incidents`);
      if (options.status) url.searchParams.set('status', options.status);
      
      const response = await fetch(url.toString());
      const incidents = await response.json();
      console.log(JSON.stringify(incidents, null, 2));
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('logs <service>')
  .description('Fetch logs for a service')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .action(async (service: string, options) => {
    try {
      const response = await fetch(`${options.url}/api/services/${service}/logs`);
      const data = await response.json();
      console.log(data.logs.join('\n'));
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('analyze <service>')
  .description('Analyze logs for a service using AI')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .action(async (service: string, options) => {
    try {
      const logsResponse = await fetch(`${options.url}/api/services/${service}/logs`);
      const { logs } = await logsResponse.json();
      
      const response = await fetch(`${options.url}/api/analyze-logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceName: service, logs }),
      });
      
      const analysis = await response.json();
      console.log(JSON.stringify(analysis, null, 2));
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('remediate <action> <service>')
  .description('Execute remediation action on a service')
  .option('-u, --url <url>', 'API base URL', 'http://localhost:3001')
  .action(async (action: string, service: string, options) => {
    try {
      const response = await fetch(`${options.url}/api/remediate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, serviceName: service }),
      });
      
      const result = await response.json();
      console.log(JSON.stringify(result, null, 2));
    } catch (error) {
      console.error('✗ Error:', error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program
  .command('server:start')
  .description('Start the Sentinel backend server')
  .action(() => {
    const server = spawn('node', ['server.js'], {
      cwd: __dirname,
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production' },
    });
    
    server.on('close', (code) => {
      process.exit(code || 0);
    });
  });

program
  .command('dev')
  .description('Start development servers (frontend + backend)')
  .action(() => {
    const frontend = spawn('npm', ['run', 'dev'], {
      cwd: __dirname,
      stdio: 'inherit',
    });
    
    const backend = spawn('npm', ['run', 'server'], {
      cwd: __dirname,
      stdio: 'inherit',
    });
    
    const cleanup = () => {
      frontend.kill();
      backend.kill();
      process.exit(0);
    };
    
    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
  });

program.parse();