import Ajv, { JSONSchemaType, ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);

const SCHEMA_PATH = path.join(__dirname, 'schemas', 'server-config.json');

let validateConfig: ValidateFunction | null = null;

export function getConfigValidator(): ValidateFunction {
  if (!validateConfig) {
    const schema = JSON.parse(fs.readFileSync(SCHEMA_PATH, 'utf-8')) as JSONSchemaType<any>;
    validateConfig = ajv.compile(schema);
  }
  return validateConfig;
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    field: string;
    message: string;
    value?: any;
  }> | null;
}

export function validateServerConfig(config: any): ValidationResult {
  const validate = getConfigValidator();
  const valid = validate(config);
  
  if (valid) {
    return { valid: true, errors: null };
  }
  
  const errors = (validate.errors || []).map(err => ({
    field: err.instancePath || err.schemaPath || 'root',
    message: err.message || 'Validation failed',
    value: err.data,
  }));
  
  return { valid: false, errors };
}

export function validateConfigFile(configPath: string): ValidationResult {
  try {
    const content = fs.readFileSync(configPath, 'utf-8');
    const yaml = require('js-yaml');
    const config = yaml.load(content);
    return validateServerConfig(config);
  } catch (error) {
    return { 
      valid: false, 
      errors: [{ field: 'file', message: `Failed to parse config file: ${error.message}` }] 
    };
  }
}

// Validate individual service object
export function validateService(service: any): ValidationResult {
  const schema = {
    type: 'object',
    required: ['name', 'type'],
    properties: {
      name: { type: 'string', pattern: '^[a-zA-Z0-9_-]+$', maxLength: 64 },
      type: { type: 'string', enum: ['docker', 'nginx', 'postgres', 'vercel', 'render', 'systemd', 'kubernetes', 'static', 'custom'] },
      container_name: { type: 'string', maxLength: 128 },
      health_check: { type: 'string', format: 'uri', maxLength: 512 },
      host: { type: 'string', maxLength: 256 },
      port: { type: 'integer', minimum: 1, maximum: 65535 },
      username: { type: 'string', maxLength: 64 },
      details: { type: 'string', maxLength: 512 },
    },
  } as JSONSchemaType<any>;
  
  const validate = ajv.compile(schema);
  const valid = validate(service);
  
  if (valid) return { valid: true, errors: null };
  
  return {
    valid: false,
    errors: (validate.errors || []).map(err => ({
      field: err.instancePath,
      message: err.message || 'Invalid service',
      value: err.data,
    })),
  };
}

// Validate maintenance window
export function validateMaintenanceWindow(window: any): ValidationResult {
  const schema = {
    type: 'object',
    required: ['days', 'start_time', 'end_time'],
    properties: {
      days: {
        type: 'array',
        minItems: 1,
        maxItems: 7,
        uniqueItems: true,
        items: { type: 'string', enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
      },
      start_time: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
      end_time: { type: 'string', pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$' },
    },
  } as JSONSchemaType<any>;
  
  const validate = ajv.compile(schema);
  const valid = validate(window);
  
  if (valid) return { valid: true, errors: null };
  
  return {
    valid: false,
    errors: (validate.errors || []).map(err => ({
      field: err.instancePath,
      message: err.message || 'Invalid maintenance window',
      value: err.data,
    })),
  };
}