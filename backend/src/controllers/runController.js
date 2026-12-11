const runService = require("../services/runService");
const { toRunDto } = require("../utils/serializers");

exports.list = async (req, res, next) => {
  try {
    const { items, next_cursor } = await runService.listHistory(req.userId, req.query);
    res.json({
      success: true,
      data: {
        items: items.map((r) => ({ ...toRunDto(r), path_name: r.Path.name, path_end_label: r.Path.end_label ?? null })),
        next_cursor,
      },
    });
  } catch (err) {
    next(err);
  }
};
