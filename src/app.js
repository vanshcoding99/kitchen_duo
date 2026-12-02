const path = require('path');
const express = require('express');
const { buildServices } = require('./container');
const { requireAdmin, isAdminEmail } = require('./middleware/requireAdmin');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { createHealthRouter } = require('./routes/healthRoutes');
const { createRecipeRouter } = require('./routes/recipeRoutes');
const { createAccountRouter } = require('./routes/accountRoutes');
const { createGroceryRouter } = require('./routes/groceryRoutes');
const { createMealPlanRouter } = require('./routes/mealPlanRoutes');
const { createCookRouter } = require('./routes/cookRoutes');
const { createCommunityRouter } = require('./routes/communityRoutes');
const { createChecklistRouter } = require('./routes/checklistRoutes');
const { createAdminRouter } = require('./routes/adminRoutes');
const { createPhotoRouter } = require('./routes/photoRoutes');
const { createUploadRouter } = require('./routes/uploadRoutes');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({ db, config, logger = console, cache, clock, storage }) {
  const services = buildServices({ db, config, cache, clock, storage });
  const { authService, auditLog, moderationService } = services;
  const adminOnly = requireAdmin({ adminKey: config.adminKey, authService, adminEmails: config.adminEmails });
  const isAdmin = (email) => isAdminEmail(email, config.adminEmails);

  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));
  app.use('/uploads', express.static(config.uploadDir));

  app.use(createHealthRouter({ db, logger }));
  app.use(createRecipeRouter({ recipeService: services.recipeService, auditLog, adminOnly }));
  app.use(createAccountRouter({ ...services, isAdmin }));
  app.use(createGroceryRouter(services));
  app.use(createMealPlanRouter(services));
  app.use(createCookRouter(services));
  app.use(createCommunityRouter(services));
  app.use(createChecklistRouter(services));
  app.use(createAdminRouter({ statsRepository: services.repositories.stats, moderationService, auditLog, adminOnly }));
  app.use(createPhotoRouter(services));
  app.use(createUploadRouter({ ...services, maxBytes: config.limits.maxUploadBytes }));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };
