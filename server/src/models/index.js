const sequelize = require('../db');
const { DataTypes } = require('sequelize');
const enums = require('../db/enums');

// Импорт всех моделей
const Client = require('./Client')(sequelize, DataTypes, enums);
const ProfileSetting = require('./ProfileSetting')(sequelize, DataTypes);
const NailShape = require('./NailShape')(sequelize, DataTypes);
const Technique = require('./Technique')(sequelize, DataTypes, enums);
const ManicureColor = require('./ManicureColor')(sequelize, DataTypes, enums);
const Material = require('./Material')(sequelize, DataTypes);
const DesignTag = require('./DesignTag')(sequelize, DataTypes);
const Design = require('./Design')(sequelize, DataTypes, enums);
const DesignPhoto = require('./DesignPhoto')(sequelize, DataTypes);
const DesignMLMetadata = require('./DesignMLMetadata')(sequelize, DataTypes);
const DesignTechniquesMap = require('./DesignTechniquesMap')(sequelize, DataTypes);
const DesignColor = require('./DesignColor')(sequelize, DataTypes);
const DesignMaterial = require('./DesignMaterial')(sequelize, DataTypes);
const DesignTagsMap = require('./DesignTagsMap')(sequelize, DataTypes);
const UserSubmittedDesign = require('./UserSubmittedDesign')(sequelize, DataTypes, enums);
const UserDesignPhoto = require('./UserDesignPhoto')(sequelize, DataTypes);
const UserDesignMetadata = require('./UserDesignMetadata')(sequelize, DataTypes);
const DesignReport = require('./DesignReport')(sequelize, DataTypes);
const ManicureHistory = require('./ManicureHistory')(sequelize, DataTypes);
const HistoryTechnique = require('./HistoryTechnique')(sequelize, DataTypes);
const HistoryColor = require('./HistoryColor')(sequelize, DataTypes);
const GalleryPhoto = require('./GalleryPhoto')(sequelize, DataTypes);
const Comment = require('./Comment')(sequelize, DataTypes);
const Favorite = require('./Favorite')(sequelize, DataTypes, enums);
const DesignView = require('./DesignView')(sequelize, DataTypes);
const DesignLike = require('./DesignLike')(sequelize, DataTypes);
const DesignComment = require('./DesignComment')(sequelize, DataTypes);
const Achievement = require('./Achievement')(sequelize, DataTypes);
const ClientAchievement = require('./ClientAchievement')(sequelize, DataTypes);
const Notification = require('./Notification')(sequelize, DataTypes, enums);

// Определение связей
const models = {
  Client,
  ProfileSetting,
  NailShape,
  Technique,
  ManicureColor,
  Material,
  DesignTag,
  Design,
  DesignPhoto,
  DesignMLMetadata,
  DesignTechniquesMap,
  DesignColor,
  DesignMaterial,
  DesignTagsMap,
  UserSubmittedDesign,
  UserDesignPhoto,
  UserDesignMetadata,
  DesignReport,
  ManicureHistory,
  HistoryTechnique,
  HistoryColor,
  GalleryPhoto,
  Comment,
  Favorite,
  DesignView,
  DesignLike,
  DesignComment,
  Achievement,
  ClientAchievement,
  Notification,
};

// Установка связей
Object.keys(models).forEach(modelName => {
  if (models[modelName].associate) {
    models[modelName].associate(models);
  }
});

module.exports = models;

