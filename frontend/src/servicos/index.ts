/**
 * Barrel export dos serviços.
 */
export * from './api';
export * from './ServiceProvider';
export {
  getService,
  forceMockMode,
  forceMysqlMode,
  getBackendMode,
} from './ServiceProvider';