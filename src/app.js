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
const { createDashboardService } = require('./services/dashboardService');
const { createHouseholdRepository } = require('./repositories/householdRepository');
const { createGroceryService } = require('./services/groceryService');
const { createRewardsService } = require('./services/rewardsService');
const { createCommunityService } = require('./services/communityService');
const { createWeeklyChallenge } = require('./services/weeklyChallenge');
const { createChallengeRewardRepository } = require('./repositories/challengeRewardRepository');
const { createStatsRepository } = require('./repositories/statsRepository');
const { createUploadService } = require('./services/uploadService');
const { createStorage } = require('./storage');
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
const { createPhotoRouter } = require('./routes/photoRoutes');
const { requireAdmin, isAdminEmail } = require('./middleware/requireAdmin');
const { createAuditLog } = require('./services/auditLog');
const { createModerationService } = require('./services/moderationService');
const { createAuditRepository } = require('./repositories/auditRepository');
const { createChallengeRepository } = require('./repositories/challengeRepository');
const { createReportRepository } = require('./repositories/reportRepository');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({
  db,
  config,
  logger = console,
  cache = new TtlCache({ ttlMs: config.cacheTtlMs }),
  clock = () => new Date(),
  storage = createStorage(config),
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
  const auditLog = createAuditLog({ auditRepository: createAuditRepository(db), limits: config.limits, clock });
  const moderationService = createModerationService({
    challengeRepository: createChallengeRepository(db),
    reportRepository: createReportRepository(db),
    cookRepository: createCookRepository(db),
    auditLog,
    defaultChallenges: config.challenges,
    limits: config.limits,
    clock,
  });
  const weeklyChallenge = createWeeklyChallenge({ listChallenges: moderationService.activeChallenges, clock });
  const adminOnly = requireAdmin({ adminKey: config.adminKey, authService, adminEmails: config.adminEmails });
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
  const dashboardService = createDashboardService({
    mealPlanService,
    communityService,
    householdService,
    cookRepository: createCookRepository(db),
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
  app.use(createRecipeRouter({ recipeService, auditLog, adminOnly }));
  app.use(
    createAccountRouter({
      accountService,
      householdService,
      authService,
      isAdmin: (email) => isAdminEmail(email, config.adminEmails),
    })
  );
  app.use(createGroceryRouter({ groceryService }));
  app.use(createMealPlanRouter({ mealPlanService, dashboardService, authService }));
  app.use(createCookRouter({ rewardsService, authService }));
  app.use(createCommunityRouter({ communityService, authService }));
  app.use(createChecklistRouter({ checklistService, authService }));
  app.use(createAdminRouter({ statsRepository: createStatsRepository(db), moderationService, auditLog, adminOnly }));
  app.use(createPhotoRouter({ moderationService, authService }));
  app.use(createUploadRouter({ uploadService, authService, maxBytes: config.limits.maxUploadBytes }));

  app.use(notFoundHandler);
  app.use(errorHandler(logger));
  return app;
}

module.exports = { createApp };
