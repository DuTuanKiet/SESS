require('dotenv').config({ path: require('node:path').resolve(__dirname, '../.env') });
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const env = require('../src/config/env');

const User = require('../src/models/User');
const UserProfile = require('../src/models/UserProfile');
const Mentor = require('../src/models/Mentor');
const StudentWhitelist = require('../src/models/StudentWhitelist');
const JudgeWhitelist = require('../src/models/JudgeWhitelist');
const CatalogItem = require('../src/models/CatalogItem');
const EvaluationRubric = require('../src/models/EvaluationRubric');
const Competition = require('../src/models/Competition');
const Project = require('../src/models/Project');
const ProjectMember = require('../src/models/ProjectMember');
const MentorAssignment = require('../src/models/MentorAssignment');
const ProjectMilestone = require('../src/models/ProjectMilestone');
const ProjectFeedback = require('../src/models/ProjectFeedback');
const EvaluationRound = require('../src/models/EvaluationRound');
const HumanEvaluation = require('../src/models/HumanEvaluation');
const VotingCampaign = require('../src/models/VotingCampaign');
const ProjectVote = require('../src/models/ProjectVote');
const News = require('../src/models/News');
const Appeal = require('../src/models/Appeal');
const RewardClaim = require('../src/models/RewardClaim');
const Notification = require('../src/models/Notification');
const SiteContent = require('../src/models/SiteContent');
const EmailLog = require('../src/models/EmailLog');
const AuditLog = require('../src/models/AuditLog');
const Otp = require('../src/models/Otp');
const ContactMessage = require('../src/models/ContactMessage');
const CloudFileUpload = require('../src/models/CloudFileUpload');
const EmergencyJudgeReassignment = require('../src/models/EmergencyJudgeReassignment');
const HonorHistory = require('../src/models/HonorHistory');
const EvaluationSubmission = require('../src/models/EvaluationSubmission');
const ScoreOverride = require('../src/models/ScoreOverride');
const ProjectRevision = require('../src/models/ProjectRevision');
const ProjectMemberChangeRequest = require('../src/models/ProjectMemberChangeRequest');
const ProjectCancellationRequest = require('../src/models/ProjectCancellationRequest');
const MilestoneComment = require('../src/models/MilestoneComment');
const AssignmentCancellationRequest = require('../src/models/AssignmentCancellationRequest');

const MODELS = [
  { name: 'User', model: User },
  { name: 'UserProfile', model: UserProfile },
  { name: 'Mentor', model: Mentor },
  { name: 'StudentWhitelist', model: StudentWhitelist },
  { name: 'JudgeWhitelist', model: JudgeWhitelist },
  { name: 'CatalogItem', model: CatalogItem },
  { name: 'EvaluationRubric', model: EvaluationRubric },
  { name: 'Competition', model: Competition },
  { name: 'Project', model: Project },
  { name: 'ProjectMember', model: ProjectMember },
  { name: 'MentorAssignment', model: MentorAssignment },
  { name: 'ProjectMilestone', model: ProjectMilestone },
  { name: 'ProjectFeedback', model: ProjectFeedback },
  { name: 'EvaluationRound', model: EvaluationRound },
  { name: 'HumanEvaluation', model: HumanEvaluation },
  { name: 'VotingCampaign', model: VotingCampaign },
  { name: 'ProjectVote', model: ProjectVote },
  { name: 'News', model: News },
  { name: 'Appeal', model: Appeal },
  { name: 'RewardClaim', model: RewardClaim },
  { name: 'Notification', model: Notification },
  { name: 'SiteContent', model: SiteContent },
  { name: 'EmailLog', model: EmailLog },
  { name: 'AuditLog', model: AuditLog },
  { name: 'Otp', model: Otp },
  { name: 'ContactMessage', model: ContactMessage },
  { name: 'CloudFileUpload', model: CloudFileUpload },
  { name: 'EmergencyJudgeReassignment', model: EmergencyJudgeReassignment },
  { name: 'HonorHistory', model: HonorHistory },
  { name: 'EvaluationSubmission', model: EvaluationSubmission },
  { name: 'ScoreOverride', model: ScoreOverride },
  { name: 'ProjectRevision', model: ProjectRevision },
  { name: 'ProjectMemberChangeRequest', model: ProjectMemberChangeRequest },
  { name: 'ProjectCancellationRequest', model: ProjectCancellationRequest },
  { name: 'MilestoneComment', model: MilestoneComment },
  { name: 'AssignmentCancellationRequest', model: AssignmentCancellationRequest },
];

const SNAPSHOT_DIR = path.resolve(__dirname, '../db-snapshot');

function ensureSnapshotDir() {
  if (!fs.existsSync(SNAPSHOT_DIR)) {
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  }
}

async function connectDB() {
  const useLegacyConnection = !process.env.MONGO_URI && Boolean(process.env.MONGODB_URI);
  if (useLegacyConnection) {
    const connectLegacyDB = require('../src/config/db');
    await connectLegacyDB();
  } else {
    const { connectDatabase } = require('../src/config/database');
    await connectDatabase();
  }
}

async function exportSnapshot(options = {}) {
  await connectDB();
  ensureSnapshotDir();

  const { collections, outputDir = SNAPSHOT_DIR, pretty = true } = options;
  const modelsToExport = collections ? MODELS.filter(m => collections.includes(m.name)) : MODELS;

  console.log(`[EXPORT] Exporting ${modelsToExport.length} collections to ${outputDir}`);

  const manifest = {
    exportedAt: new Date().toISOString(),
    collections: [],
  };

  for (const { name, model } of modelsToExport) {
    try {
      let docs;
      if (name === 'User') {
        // Use raw collection to get password field (select: false in schema prevents normal select)
        const collection = mongoose.connection.db.collection('users');
        docs = await collection.find({}).toArray();
      } else {
        const query = model.find({});
        docs = await query.lean();
      }
      const filePath = path.join(outputDir, `${name}.json`);
      const content = pretty ? JSON.stringify(docs, null, 2) : JSON.stringify(docs);
      fs.writeFileSync(filePath, content, 'utf8');
      manifest.collections.push({ name, count: docs.length, file: `${name}.json` });
      console.log(`[EXPORT] ${name}: ${docs.length} documents`);
    } catch (error) {
      console.error(`[EXPORT] Failed to export ${name}:`, error.message);
      manifest.collections.push({ name, count: 0, file: `${name}.json`, error: error.message });
    }
  }

  const manifestPath = path.join(outputDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[EXPORT] Manifest written to ${manifestPath}`);
  console.log(`[EXPORT] Done!`);

  await mongoose.disconnect();
}

async function importSnapshot(options = {}) {
  await connectDB();
  const { inputDir = SNAPSHOT_DIR, clearFirst = false, collections } = options;

  console.log(`[IMPORT] Importing from ${inputDir}`);

  if (!fs.existsSync(inputDir)) {
    throw new Error(`Snapshot directory not found: ${inputDir}`);
  }

  const manifestPath = path.join(inputDir, 'manifest.json');
  let manifest = { collections: [] };
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    console.log(`[IMPORT] Manifest found, exported at: ${manifest.exportedAt}`);
  }

  const modelsToImport = collections
    ? MODELS.filter(m => collections.includes(m.name))
    : MODELS;

  for (const { name, model } of modelsToImport) {
    const filePath = path.join(inputDir, `${name}.json`);
    if (!fs.existsSync(filePath)) {
      console.log(`[IMPORT] ${name}: file not found, skipping`);
      continue;
    }

    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const docs = JSON.parse(content);

      if (clearFirst) {
        await model.deleteMany({});
        console.log(`[IMPORT] ${name}: cleared existing data`);
      }

      if (docs.length > 0) {
        let docsToImport = docs;
        if (name === 'User') {
          // Ensure password field exists for login (copy from passwordHash if missing)
          docsToImport = docs.map(doc => {
            if (!doc.password && doc.passwordHash) {
              return { ...doc, password: doc.passwordHash };
            }
            return doc;
          });
        }
        const ops = docsToImport.map(doc => ({
          updateOne: {
            filter: { _id: doc._id },
            update: { $set: doc },
            upsert: true,
          },
        }));
        const result = await model.bulkWrite(ops, { ordered: false });
        console.log(`[IMPORT] ${name}: ${result.upsertedCount} inserted, ${result.modifiedCount} updated`);
      } else {
        console.log(`[IMPORT] ${name}: 0 documents`);
      }
    } catch (error) {
      console.error(`[IMPORT] Failed to import ${name}:`, error.message);
    }
  }

  console.log(`[IMPORT] Done!`);
  await mongoose.disconnect();
}

async function verifySnapshot(options = {}) {
  await connectDB();
  const { inputDir = SNAPSHOT_DIR } = options;

  console.log(`[VERIFY] Verifying snapshot at ${inputDir}`);

  if (!fs.existsSync(inputDir)) {
    throw new Error(`Snapshot directory not found: ${inputDir}`);
  }

  const manifestPath = path.join(inputDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    throw new Error('Manifest not found');
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  console.log(`[VERIFY] Manifest exported at: ${manifest.exportedAt}`);

  for (const coll of manifest.collections) {
    if (coll.error) {
      console.log(`[VERIFY] ${coll.name}: SKIPPED (export error: ${coll.error})`);
      continue;
    }
    const filePath = path.join(inputDir, coll.file);
    if (!fs.existsSync(filePath)) {
      console.log(`[VERIFY] ${coll.name}: MISSING FILE`);
      continue;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const docs = JSON.parse(content);
    console.log(`[VERIFY] ${coll.name}: ${docs.length} documents in file (manifest: ${coll.count})`);
  }

  await mongoose.disconnect();
}

const command = process.argv[2];
const args = process.argv.slice(3);

const parseArgs = () => {
  const opts = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--collections' && args[i + 1]) {
      opts.collections = args[i + 1].split(',');
      i++;
    } else if (args[i] === '--dir' && args[i + 1]) {
      opts.dir = args[i + 1];
      i++;
    } else if (args[i] === '--clear') {
      opts.clearFirst = true;
    } else if (args[i] === '--no-pretty') {
      opts.pretty = false;
    }
  }
  return opts;
};

async function main() {
  const opts = parseArgs();

  try {
    switch (command) {
      case 'export':
        await exportSnapshot({ ...opts, outputDir: opts.dir });
        break;
      case 'import':
        await importSnapshot({ ...opts, inputDir: opts.dir });
        break;
      case 'verify':
        await verifySnapshot({ ...opts, inputDir: opts.dir });
        break;
      default:
        console.log('Usage:');
        console.log('  node sync-handover-db.js export [--collections User,Project,...] [--dir <path>] [--no-pretty]');
        console.log('  node sync-handover-db.js import [--collections User,Project,...] [--dir <path>] [--clear]');
        console.log('  node sync-handover-db.js verify [--dir <path>]');
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();