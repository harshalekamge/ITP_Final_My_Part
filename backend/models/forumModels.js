// Community forum, from the malith branch, now tied to real user accounts.
import mongoose from "mongoose";

const { Schema } = mongoose;

const postSchema = new Schema(
  {
    content: { type: String, required: true, trim: true },
    attachment: { type: String, default: "" },
    author: { type: Schema.Types.ObjectId, ref: "user", required: true },
    comments: {
      type: [
        new Schema(
          {
            content: { type: String, required: true, trim: true },
            author: { type: Schema.Types.ObjectId, ref: "user", required: true },
          },
          { timestamps: true }
        ),
      ],
      default: [],
    },
    flaggedBy: { type: [Schema.Types.ObjectId], ref: "user", default: [] },
    favoritedBy: { type: [Schema.Types.ObjectId], ref: "user", default: [] },
  },
  { timestamps: true }
);
export const Post = mongoose.models.Post || mongoose.model("Post", postSchema);

const answerSchema = new Schema(
  {
    content: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "user", required: true },
  },
  { timestamps: true }
);

const questionSchema = new Schema(
  {
    title: { type: String, trim: true, default: "" },
    content: { type: String, required: true, trim: true },
    author: { type: Schema.Types.ObjectId, ref: "user", required: true },
    answers: { type: [answerSchema], default: [] },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Question = mongoose.models.Question || mongoose.model("Question", questionSchema);

const voteSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "user", required: true },
    questionId: { type: Schema.Types.ObjectId, ref: "Question", required: true },
    vote: { type: Number, enum: [1, -1], required: true },
  },
  { timestamps: true }
);
voteSchema.index({ userId: 1, questionId: 1 }, { unique: true });
export const Vote = mongoose.models.Vote || mongoose.model("Vote", voteSchema);
