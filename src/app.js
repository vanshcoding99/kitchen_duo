const path = require('path');
const express = require('express');
const { TtlCache } = require('./services/cache');
const { createAuthService } = require('./services/authService');
const { createRecipeService } = require('./services/recipeService');
const { createAccountService } = require('./services/accountService');
const { createGroceryService } = require('./services/groceryService');
const { createRewardsService } = require('./services/rewardsService');
const { createCommunityService } = require('./services/communityService');
const { createRecipeRepository } = require('./repositories/recipeRepository');
const { createUserRepository } = require('./repositories/userRepository');
const { createCookRepository } = require('./repositories/cookRepository');
const { createHealthRouter } = require('./routes/healthRoutes');
const { createRecipeRouter } = require('./routes/recipeRoutes');
const { createAccountRouter } = require('./routes/accountRoutes');
const { createGroceryRouter } = require('./routes/groceryRoutes');
const { createCookRouter } = require('./routes/cookRoutes');
const { createCommunityRouter } = require('./routes/communityRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({
  db,
  config,
  logger = console,
  cache = new TtlCache({ ttlMs: config.cacheTtlMs }),
  clock = () => new Date(),
}) {
  const recipeRepository = createRecipeRepository(db);
  const authService = createAuthService(config);
  const recipeService = createRecipeService({
    recipeRepository,
    cache,
    limits: config.limits,
  });
  const accountService = createAccountService({
    userRepository: createUserRepository(db),
    authService,
    limits: config.limits,
  });
  const groceryService = createGroceryService({ recipeService, limits: config.limits });
  const cookRepository = createCookRepository(db);
  const rewardsService = createRewardsService({
    cookRepository,
    recipeRepository,
    rewards: config.rewards,
  });
  const communityService = createCommunityService({
    cookRepository,
    challenges: config.challenges,
    leaderboardSize: config.limits.leaderboardSize,
    clock,
  });

  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));

  app.use(createHealthRouter({ db, logger }));
  app.use(createRecipeRouter({ recipeService, adminKey: config.adminKey }));
  app.use(createAccountRouter({ accountService, authService }));
  app.use(createGroceryRouter({ groceryService }));
  app.use(createCookRouter({ rewardsService, authService }));
  app.use(createCommunityRouter({ communityService, authService }));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };
