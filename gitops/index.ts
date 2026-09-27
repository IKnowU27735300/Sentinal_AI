import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';
import { validateConfigFile } from '../schemas/validate.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface GitOpsConfig {
  repoUrl: string;
  branch: string;
  configPath: string;
  syncIntervalMs: number;
  autoPush: boolean;
  autoPull: boolean;
  sshKeyPath?: string;
  username?: string;
  password?: string;
}

export interface GitStatus {
  clean: boolean;
  currentBranch: string;
  ahead: number;
  behind: number;
  uncommittedFiles: string[];
  lastCommit: {
    hash: string;
    message: string;
    author: string;
    date: string;
  } | null;
}

export class GitOpsManager {
  private config: GitOpsConfig | null = null;
  private syncInterval: NodeJS.Timeout | null = null;
  private repoPath: string;

  constructor(repoPath: string = process.cwd()) {
    this.repoPath = repoPath;
  }

  configure(config: GitOpsConfig) {
    this.config = config;
  }

  async init(): Promise<boolean> {
    if (!this.config) throw new Error('GitOps not configured');

    // Check if git repo exists
    const gitDir = path.join(this.repoPath, '.git');
    if (!fs.existsSync(gitDir)) {
      // Initialize git repo
      await this.runGit(['init']);
      await this.runGit(['remote', 'add', 'origin', this.config.repoUrl]);
    }

    // Configure git
    if (this.config.sshKeyPath) {
      process.env.GIT_SSH_COMMAND = `ssh -i ${this.config.sshKeyPath}`;
    }

    return true;
  }

  async getStatus(): Promise<GitStatus> {
    const [statusOut, branchOut, logOut] = await Promise.all([
      this.runGit(['status', '--porcelain']),
      this.runGit(['branch', '--show-current']),
      this.runGit(['log', '-1', '--format=%H|%s|%an|%ad', '--date=iso']),
    ]);

    const files = statusOut.stdout.trim().split('\n').filter(Boolean);
    const clean = files.length === 0;
    const currentBranch = branchOut.stdout.trim();

    let lastCommit = null;
    if (logOut.stdout.trim()) {
      const [hash, message, author, date] = logOut.stdout.trim().split('|');
      lastCommit = { hash, message, author, date };
    }

    // Get ahead/behind
    let ahead = 0, behind = 0;
    try {
      const upstream = await this.runGit(['rev-list', '--left-right', '--count', `${currentBranch}...origin/${currentBranch}`]);
      const counts = upstream.stdout.trim().split('\t');
      ahead = parseInt(counts[0], 10);
      behind = parseInt(counts[1], 10);
    } catch {
      // No upstream
    }

    return {
      clean,
      currentBranch,
      ahead,
      behind,
      uncommittedFiles: files,
      lastCommit,
    };
  }

  async pull(): Promise<boolean> {
    if (!this.config) throw new Error('GitOps not configured');
    
    try {
      await this.runGit(['fetch', 'origin']);
      await this.runGit(['pull', 'origin', this.config.branch]);
      return true;
    } catch (error) {
      console.error('[GitOps] Pull failed:', error);
      return false;
    }
  }

  async push(message?: string): Promise<boolean> {
    if (!this.config) throw new Error('GitOps not configured');
    if (!this.config.autoPush) return false;

    try {
      const status = await this.getStatus();
      if (status.clean) return true; // Nothing to push

      await this.runGit(['add', this.config.configPath]);
      await this.runGit(['commit', '-m', message || `chore: update config via Sentinel`]);
      await this.runGit(['push', 'origin', this.config.branch]);
      return true;
    } catch (error) {
      console.error('[GitOps] Push failed:', error);
      return false;
    }
  }

  async syncConfig(config: any): Promise<boolean> {
    if (!this.config) throw new Error('GitOps not configured');

    // Write config to file
    const configYaml = yaml.dump(config, { indent: 2, lineWidth: -1 });
    const fullPath = path.join(this.repoPath, this.config.configPath);
    
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, configYaml);

    // Validate
    const validation = validateConfigFile(fullPath);
    if (!validation.valid) {
      throw new Error(`Config validation failed: ${validation.errors?.map(e => e.message).join(', ')}`);
    }

    // Push if autoPush enabled
    if (this.config.autoPush) {
      return this.push(`chore: update ${this.config.configPath}`);
    }
    
    return true;
  }

  startAutoSync(onConfigChange: (config: any) => void) {
    if (this.syncInterval) return;

    this.syncInterval = setInterval(async () => {
      if (!this.config) return;

      try {
        // Pull latest
        if (this.config.autoPull) {
          const pulled = await this.pull();
          if (pulled) {
            // Reload config
            const fullPath = path.join(this.repoPath, this.config.configPath);
            if (fs.existsSync(fullPath)) {
              const content = fs.readFileSync(fullPath, 'utf-8');
              const config = yaml.load(content);
              onConfigChange(config);
            }
          }
        }
      } catch (error) {
        console.error('[GitOps] Auto-sync error:', error);
      }
    }, this.config.syncIntervalMs);
  }

  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  private runGit(args: string[]): Promise<{ stdout: string; stderr: string }> {
    return new Promise((resolve, reject) => {
      const child = spawn('git', args, { 
        cwd: this.repoPath,
        env: { ...process.env, GIT_SSH_COMMAND: process.env.GIT_SSH_COMMAND },
      });
      
      let stdout = '', stderr = '';
      child.stdout.on('data', d => stdout += d.toString());
      child.stderr.on('data', d => stderr += d.toString());
      child.on('close', code => {
        if (code === 0) resolve({ stdout, stderr });
        else reject(new Error(`git ${args.join(' ')} failed: ${stderr}`));
      });
    });
  }
}

// GitHub webhook handler for auto-sync
export async function handleGitHubWebhook(payload: any, manager: GitOpsManager, onConfigChange: (config: any) => void) {
  // Verify signature in production
  // const signature = req.headers['x-hub-signature-256'];
  
  if (payload.ref === `refs/heads/${manager['config']?.branch}`) {
    console.log('[GitOps] GitHub push received, syncing...');
    const pulled = await manager.pull();
    if (pulled) {
      const fullPath = path.join(manager['repoPath'], manager['config']?.configPath);
      if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf-8');
        const config = yaml.load(content);
        onConfigChange(config);
      }
    }
  }
}

export const gitOpsManager = new GitOpsManager();