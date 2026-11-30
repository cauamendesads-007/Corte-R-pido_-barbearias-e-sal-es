/**
 * Barrel export dos serviços.
 */
export * from './api';
export {
  getService,
  forceMockMode,
  forceMysqlMode,
  getBackendMode,
} from './ServiceProvider';