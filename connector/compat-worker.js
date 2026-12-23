import legacy from './active-connector.js';
import {makeCompatibilityWorker} from './compat-router.js';
export default makeCompatibilityWorker(legacy);
