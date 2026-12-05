import {
  Button,
  Card,
  Classes,
  Dialog,
  DialogBody,
  Elevation,
  H3,
  H4,
  H6,
  Icon,
  Intent,
  MenuItem,
  Text,
} from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import type { ItemRenderer } from '@blueprintjs/select';
import { Select } from '@blueprintjs/select';
import { useState } from 'react';
import { NavLink } from 'react-router';
import Textarea from 'react-textarea-autosize';

import defaultCoverImage from '../../assets/default_cover_image.jpg';
import type { AssessmentOverview, AssessmentType } from '../assessment/AssessmentTypes';
import ControlButton from '../ui/ControlButton';
import Markdown from '../ui/Markdown';
import Constants from '../utils/Constants';
import { getPrettyDate } from '../utils/DateHelper';
import { exportXml, storeLocalAssessmentOverview } from '../XMLParser/XMLParserHelper';

type Props = {
  updateEditingOverview: (overview: AssessmentOverview) => void;
  listingPath: string;
  overview: AssessmentOverview;
  assessmentTypes: AssessmentType[];
};

export function EditingOverviewCard(props: Props) {
  const [editingOverviewField, setEditingOverviewField] = useState('');
  const [fieldValue, setFieldValue] = useState<string | number>('');
  const [showOptionsOverlay, setShowOptionsOverlay] = useState(false);

  const saveEditOverview = (field: keyof AssessmentOverview) => () => {
    const overview = {
      ...props.overview,
      [field]: fieldValue,
    };
    setEditingOverviewField('');
    setFieldValue('');
    storeLocalAssessmentOverview(overview);
    props.updateEditingOverview(overview);
  };

  const handleEditOverview = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFieldValue(e.currentTarget.value);
  };

  const toggleEditField = (field: keyof AssessmentOverview) => () => {
    if (editingOverviewField !== field) {
      setEditingOverviewField(field);
      const value = props.overview[field];
      setFieldValue(typeof value === 'string' || typeof value === 'number' ? value : '');
    }
  };

  const toggleOptionsOverlay = () => {
    setShowOptionsOverlay(!showOptionsOverlay);
  };

  const handleExportXml = () => {
    exportXml();
  };

  const makeEditingOverviewTextarea = (field: keyof AssessmentOverview) => (
    <Textarea
      autoFocus
      className={'editing-textarea'}
      onChange={handleEditOverview}
      onBlur={saveEditOverview(field)}
      value={fieldValue}
    />
  );

  const makeEditingOverviewCard = (overview: AssessmentOverview) => (
    <div>
      <Card className="row listing" elevation={Elevation.ONE}>
        <div className="col-xs-3 listing-picture" onClick={toggleEditField('coverImage')}>
          {editingOverviewField === 'coverImage' ? (
            makeEditingOverviewTextarea('coverImage')
          ) : (
            <img
              alt="Assessment cover"
              className={`cover-image-${overview.status}`}
              src={overview.coverImage ? overview.coverImage : defaultCoverImage}
            />
          )}
        </div>

        <div className="col-xs-9 listing-text">
          {makeEditingOverviewCardTitle(overview, overview.title)}
          <div className="row listing-xp">
            <H6> {`Max XP: ${overview.maxXp}`} </H6>
          </div>
          <div className="row listing-description" onClick={toggleEditField('shortSummary')}>
            {editingOverviewField === 'shortSummary' ? (
              makeEditingOverviewTextarea('shortSummary')
            ) : (
              <Markdown content={createPlaceholder(overview.shortSummary)} />
            )}
          </div>
          <div className="listing-controls">
            <Text className="listing-due-date">
              <Icon className="listing-due-icon" size={12} icon={IconNames.TIME} />
              <div className="date-container">Opens at:&nbsp;</div>
              <div className="date-container" onClick={toggleEditField('openAt')}>
                {editingOverviewField === 'openAt'
                  ? makeEditingOverviewTextarea('openAt')
                  : `${getPrettyDate(overview.openAt)}`}
              </div>

              <div className="date-container">&nbsp;&nbsp;Due:&nbsp;</div>
              <div className="date-container" onClick={toggleEditField('closeAt')}>
                {editingOverviewField === 'closeAt'
                  ? makeEditingOverviewTextarea('closeAt')
                  : `${getPrettyDate(overview.closeAt)}`}
              </div>
            </Text>
            <Button icon={IconNames.WRENCH} variant="minimal" onClick={toggleOptionsOverlay}>
              Other Options
            </Button>
            <NavLink
              to={`${props.listingPath}/${overview.id.toString()}/${Constants.defaultQuestionId}`}
            >
              <ControlButton label="Edit mission" icon={IconNames.EDIT} />
            </NavLink>
          </div>
        </div>
      </Card>
    </div>
  );

  const makeEditingOverviewCardTitle = (overview: AssessmentOverview, title: string) => (
    <div className="row listing-title">
      <Text ellipsize className={'col-xs-10'}>
        <H4 onClick={toggleEditField('title')}>
          {editingOverviewField === 'title'
            ? makeEditingOverviewTextarea('title')
            : createPlaceholder(title)}
        </H4>
      </Text>
      <div className="col-xs-2">{makeExportButton(overview)}</div>
    </div>
  );

  const makeExportButton = (overview: AssessmentOverview) => (
    <Button
      icon={IconNames.EXPORT}
      intent={Intent.DANGER}
      variant="minimal"
      onClick={handleExportXml}
    >
      Save as XML
    </Button>
  );

  const saveCategory = (i: AssessmentType, e: any) => {
    const overview = {
      ...props.overview,
      category: i,
    };
    storeLocalAssessmentOverview(overview);
    props.updateEditingOverview(overview);
  };

  const optionsOverlay = () => (
    <Dialog
      canOutsideClickClose={false}
      className="assessment-reset"
      icon={IconNames.WRENCH}
      isCloseButtonShown
      isOpen={showOptionsOverlay}
      onClose={toggleOptionsOverlay}
      title="Other options"
    >
      <DialogBody>
        <H3>Assessment Type</H3>
        {assessmentTypeSelect(props.overview.type, saveCategory)}
        <H3>Number</H3>
        <div onClick={toggleEditField('number')}>
          {editingOverviewField === 'number'
            ? makeEditingOverviewTextarea('number')
            : createPlaceholder(props.overview.number || '')}
        </div>
        <H3>Story</H3>
        <div onClick={toggleEditField('story')}>
          {editingOverviewField === 'story'
            ? makeEditingOverviewTextarea('story')
            : createPlaceholder(props.overview.story || '')}
        </div>
        <br />
        <H3>Filename</H3>
        <div onClick={toggleEditField('fileName')}>
          {editingOverviewField === 'fileName'
            ? makeEditingOverviewTextarea('fileName')
            : createPlaceholder(props.overview.fileName || '')}
        </div>
      </DialogBody>
    </Dialog>
  );

  const assessmentTypeSelect = (
    assessmentType: AssessmentType,
    handleSelect = (i: AssessmentType, e?: React.SyntheticEvent<HTMLElement>) => {},
  ) => (
    <Select<AssessmentType>
      className={Classes.MINIMAL}
      items={props.assessmentTypes}
      onItemSelect={handleSelect}
      itemRenderer={assessmentTypeRenderer}
      filterable={false}
    >
      <Button variant="minimal" text={assessmentType} endIcon={IconNames.DOUBLE_CARET_VERTICAL} />
    </Select>
  );

  return (
    <div>
      {optionsOverlay()}
      {makeEditingOverviewCard(props.overview)}
    </div>
  );
}

const createPlaceholder = (str: string): string => {
  if (str.match('^(\n| )*$')) {
    return 'Enter Value Here (If Applicable)';
  } else {
    return str;
  }
};

const assessmentTypeRenderer: ItemRenderer<AssessmentType> = (
  assessmentType,
  { handleClick, modifiers, query },
) => <MenuItem active={false} key={assessmentType} onClick={handleClick} text={assessmentType} />;
