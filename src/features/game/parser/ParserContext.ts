import type { GameCheckpoint } from '../chapter/GameChapterTypes';
import GameMap from '../location/GameMap';
import GameObjective from '../objective/GameObjective';
import GameTask from '../task/GameTask';
import ParserValidator from './ParserValidator';

export default class ParserContext {
  public static checkpoint: GameCheckpoint;
  private static actionIdNum: number;
  public static validator: ParserValidator;

  public static generateActionId() {
    ParserContext.actionIdNum++;
    return `action#${ParserContext.actionIdNum}`;
  }

  public static init() {
    ParserContext.actionIdNum = 0;

    ParserContext.checkpoint = {
      map: new GameMap(),
      startingLoc: '',
      objectives: new GameObjective(),
      tasks: new GameTask(),
    };

    ParserContext.validator = new ParserValidator(ParserContext.checkpoint);
  }
}
