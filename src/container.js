const { TtlCache } = require('./services/cache');
const { createStorage } = require('./storage');
const { createAuthService } = require('./services/authService');
const { createRecipeService } = require('./services/recipeService');
const { createAccountService } = require('./services/accountService');
const { createHouseholdService } = require('./services/householdService');
const { createGroceryService } = require('./services/groceryService');
const { createMealPlanService } = require('./services/mealPlanService');
const { createDashboardService } = require('./services/dashboardService');
const { createRewardsService } = require('./services/rewardsService');
const { createCommunityService } = require('./services/communityService');
const { createWeeklyChallenge } = require('./services/weeklyChallenge');
const { createModerationService } = require('./services/moderationService');
const { createAuditLog } = require('./services/auditLog');
const { createChecklistService } = require('./services/checklistService');
const { createUploadService } = require('./services/uploadService');
const { createRecipeRepository } = require('./repositories/recipeRepository');
const { createUserRepository } = require('./repositories/userRepository');
const { createHouseholdRepository } = require('./repositories/householdRepository');
const { createMealPlanRepository } = require('./repositories/mealPlanRepository');
const { createCookRepository } = require('./repositories/cookRepository');
const { createChallengeRewardRepository } = require('./repositories/challengeRewardRepository');
const { createChallengeRepository } = require('./repositories/challengeRepository');
const { createReportRepository } = require('./repositories/reportRepository');
const { createAuditRepository } = require('./repositories/auditRepository');
const { createChecklistRepository } = require('./repositories/checklistRepository');
const { createStatsRepository } = require('./repositories/statsRepository');

function createRepositories(db) {
  return {
    recipes: createRecipeRepository(db),
    users: createUserRepository(db),
    households: createHouseholdRepository(db),
    mealPlans: createMealPlanRepository(db),
    cooks: createCookRepository(db),
    challengeRewards: createChallengeRewardRepository(db),
    challenges: createChallengeRepository(db),
    reports: createReportRepository(db),
    audit: createAuditRepository(db),
    checklists: createChecklistRepository(db),
    stats: createStatsRepository(db),
  };
}

// Builds every service once, in dependency order. Tests pass their own db, clock and storage.
function buildServices({
  db,
  config,
  cache = new TtlCache({ ttlMs: config.cacheTtlMs }),
  clock = () => new Date(),
  storage = createStorage(config),
}) {
  const { limits } = config;
  const repositories = createRepositories(db);
  const authService = createAuthService(config);
  const auditLog = createAuditLog({ auditRepository: repositories.audit, limits, clock });
  const recipeService = createRecipeService({ recipeRepository: repositories.recipes, cache, limits });
  const householdService = createHouseholdService({ householdRepository: repositories.households, limits });
  const accountService = createAccountService({
    userRepository: repositories.users,
    authService,
    householdService,
    limits,
  });
  const mealPlanService = createMealPlanService({
    mealPlanRepository: repositories.mealPlans,
    recipeRepository: repositories.recipes,
    recipeService,
    householdService,
    limits,
    clock,
  });
  const moderationService = createModerationService({
    challengeRepository: repositories.challenges,
    reportRepository: repositories.reports,
    cookRepository: repositories.cooks,
    auditLog,
    defaultChallenges: config.challenges,
    limits,
    clock,
  });
  const weeklyChallenge = createWeeklyChallenge({ listChallenges: moderationService.activeChallenges, clock });
  const communityService = createCommunityService({
    cookRepository: repositories.cooks,
    rewardRepository: repositories.challengeRewards,
    weeklyChallenge,
    challengeBonus: config.rewards.challengeBonus,
    leaderboardSize: limits.leaderboardSize,
    clock,
  });

  return {
    repositories,
    authService,
    auditLog,
    recipeService,
    householdService,
    accountService,
    mealPlanService,
    moderationService,
    communityService,
    groceryService: createGroceryService({ recipeService, limits }),
    rewardsService: createRewardsService({
      db,
      recipeRepository: repositories.recipes,
      rewards: config.rewards,
      weeklyChallenge,
      limits,
      clock,
    }),
    dashboardService: createDashboardService({
      mealPlanService,
      communityService,
      householdService,
      cookRepository: repositories.cooks,
      clock,
    }),
    checklistService: createChecklistService({ checklistRepository: repositories.checklists, limits }),
    uploadService: createUploadService({ storage }),
  };
}

module.exports = { buildServices };
