const pathService = require("../services/pathService");
const runService = require("../services/runService");
const { toPathDto, toRunDto } = require("../utils/serializers");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

exports.list = wrap(async (req, res) => {
  const paths = await pathService.listByUser(req.userId);
  res.json({ success: true, data: paths.map(toPathDto) });
});

exports.create = wrap(async (req, res) => {
  const path = await pathService.create(req.userId, req.body);
  res.status(201).json({ success: true, data: toPathDto(path) });
});

exports.get = wrap(async (req, res) => {
  const path = await pathService.getOwned(req.userId, req.params.id);
  res.json({ success: true, data: toPathDto(path) });
});

exports.update = wrap(async (req, res) => {
  const path = await pathService.rename(req.userId, req.params.id, req.body.name);
  res.json({ success: true, data: toPathDto(path) });
});

exports.remove = wrap(async (req, res) => {
  const data = await pathService.remove(req.userId, req.params.id);
  res.json({ success: true, data });
});

exports.listRuns = wrap(async (req, res) => {
  const runs = await runService.listByPath(req.userId, req.params.id);
  res.json({ success: true, data: runs.map(toRunDto) });
});

exports.createRun = wrap(async (req, res) => {
  const { run, path, created } = await runService.submit(req.userId, req.params.id, req.body);
  res.status(created ? 201 : 200).json({ success: true, data: { run: toRunDto(run), path: toPathDto(path) } });
});
