const path = require('path');
const express = require('express');
const { TtlCache } = require('./services/cache');
const { createAuthService } = require('./services/authService');
const { createRecipeService } = require('./services/recipeService');
const { createAccountService } = require('./services/accountService');
const { createHouseholdService } = require('./services/householdService');
const { createMealPlanService } = require('./services/mealPlanService');
const { createMealPlanRepository } = require('./repositories/mealPlanRepository');
const { createMealPlanRouter } = require('./routes/mealPlanRoutes');
const { createHouseholdRepository } = require('./repositories/householdRepository');
const { createGroceryService } = require('./services/groceryService');
const { createRewardsService } = require('./services/rewardsService');
const { createCommunityService } = require('./services/communityService');
const { createWeeklyChallenge } = require('./services/weeklyChallenge');
const { createChallengeRewardRepository } = require('./repositories/challengeRewardRepository');
const { createStatsRepository } = require('./repositories/statsRepository');
const { createUploadService } = require('./services/uploadService');
const { createDiskStorage } = require('./storage/diskStorage');
const { createChecklistService } = require('./services/checklistService');
const { createChecklistRepository } = require('./repositories/checklistRepository');
const { createRecipeRepository } = require('./repositories/recipeRepository');
const { createUserRepository } = require('./repositories/userRepository');
const { createCookRepository } = require('./repositories/cookRepository');
const { createHealthRouter } = require('./routes/healthRoutes');
const { createRecipeRouter } = require('./routes/recipeRoutes');
const { createAccountRouter } = require('./routes/accountRoutes');
const { createGroceryRouter } = require('./routes/groceryRoutes');
const { createCookRouter } = require('./routes/cookRoutes');
const { createCommunityRouter } = require('./routes/communityRoutes');
const { createChecklistRouter } = require('./routes/checklistRoutes');
const { createUploadRouter } = require('./routes/uploadRoutes');
const { createAdminRouter } = require('./routes/adminRoutes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({
  db,
  config,
  logger = console,
  cache = new TtlCache({ ttlMs: config.cacheTtlMs }),
  clock = () => new Date(),
  storage = createDiskStorage(config.uploadDir),
}) {
  const recipeRepository = createRecipeRepository(db);
  const authService = createAuthService(config);
  const recipeService = createRecipeService({
    recipeRepository,
    cache,
    limits: config.limits,
  });
  const householdService = createHouseholdService({
    householdRepository: createHouseholdRepository(db),
    limits: config.limits,
  });
  const accountService = createAccountService({
    userRepository: createUserRepository(db),
    authService,
    householdService,
    limits: config.limits,
  });
  const groceryService = createGroceryService({ recipeService, limits: config.limits });
  const mealPlanService = createMealPlanService({
    mealPlanRepository: createMealPlanRepository(db),
    recipeRepository,
    recipeService,
    householdService,
    limits: config.limits,
    clock,
  });
  const weeklyChallenge = createWeeklyChallenge({ listChallenges: async () => config.challenges, clock });
  const rewardsService = createRewardsService({
    db,
    recipeRepository,
    rewards: config.rewards,
    weeklyChallenge,
    limits: config.limits,
    clock,
  });
  const communityService = createCommunityService({
    cookRepository: createCookRepository(db),
    rewardRepository: createChallengeRewardRepository(db),
    weeklyChallenge,
    leaderboardSize: config.limits.leaderboardSize,
    clock,
  });
  const checklistService = createChecklistService({
    checklistRepository: createChecklistRepository(db),
    limits: config.limits,
  });
  const uploadService = createUploadService({ storage });

  const app = express();
  app.use(express.json());
  app.use(express.static(PUBLIC_DIR));
  app.use('/uploads', express.static(config.uploadDir));

  app.use(createHealthRouter({ db, logger }));
  app.use(createRecipeRouter({ recipeService, adminKey: config.adminKey }));
  app.use(createAccountRouter({ accountService, householdService, authService }));
  app.use(createGroceryRouter({ groceryService }));
  app.use(createMealPlanRouter({ mealPlanService, authService }));
  app.use(createCookRouter({ rewardsService, authService }));
  app.use(createCommunityRouter({ communityService, authService }));
  app.use(createChecklistRouter({ checklistService, authService }));
  app.use(createAdminRouter({ statsRepository: createStatsRepository(db), adminKey: config.adminKey }));
  app.use(createUploadRouter({ uploadService, authService, maxBytes: config.limits.maxUploadBytes }));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };
