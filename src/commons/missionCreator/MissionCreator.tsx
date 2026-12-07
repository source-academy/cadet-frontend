import { FileInput } from '@blueprintjs/core';
import { IconNames } from '@blueprintjs/icons';
import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch } from 'src/commons/hooks/useAppDispatch';
import { parseString } from 'xml2js';

import SessionActions from '../application/actions/SessionActions';
import {
  type Assessment,
  type AssessmentOverview,
  assessmentTemplate,
  overviewTemplate,
} from '../assessment/AssessmentTypes';
import ControlButton from '../ui/ControlButton';
import {
  makeEntireAssessment,
  retrieveLocalAssessment,
  storeLocalAssessment,
  storeLocalAssessmentOverview,
} from '../XMLParser/XMLParserHelper';

type Props = {
  updateEditingOverview: (overview: AssessmentOverview) => void;
};

function MissionCreator(props: Props) {
  const [fileInputText, setFileInputText] = useState('Import XML');

  const dispatch = useAppDispatch();
  const newAssessment = useCallback(
    (assessment: Assessment) => dispatch(SessionActions.updateAssessment(assessment)),
    [dispatch],
  );

  useEffect(() => {
    const assessment = retrieveLocalAssessment();
    if (assessment) {
      newAssessment(assessment);
    }
  }, [newAssessment]);

  const handleFileRead = (file: File, fileReader: FileReader) => () => {
    const content = fileReader.result;
    if (content) {
      parseString(content, (err: any, result: any) => {
        try {
          const entireAssessment: [AssessmentOverview, Assessment] = makeEntireAssessment(result);
          entireAssessment[0].fileName = file.name.slice(0, -4);
          storeLocalAssessmentOverview(entireAssessment[0]);
          props.updateEditingOverview(entireAssessment[0]);

          storeLocalAssessment(entireAssessment[1]);
          newAssessment(entireAssessment[1]);
          setFileInputText('Success!');
        } catch (err) {
          setFileInputText('Invalid XML!');
        }
      });
    }
  };

  const handleChangeFile = (e: any) => {
    const files = e.target.files;
    if (e.target.files) {
      const fileReader = new FileReader();
      fileReader.onloadend = handleFileRead(files[0], fileReader);
      fileReader.readAsText(files[0]);
    }
  };

  const makeMission = () => {
    storeLocalAssessmentOverview(overviewTemplate());
    props.updateEditingOverview(overviewTemplate());
    storeLocalAssessment(assessmentTemplate());
    newAssessment(assessmentTemplate());
  };

  return (
    <div>
      <div>Please ensure that the xml uploaded is trustable.</div>
      <div>
        <FileInput
          text={fileInputText}
          inputProps={{ accept: '.xml' }}
          onChange={handleChangeFile}
        />
      </div>
      <div>
        <ControlButton label="Make New Mission" icon={IconNames.NEW_OBJECT} onClick={makeMission} />
      </div>
    </div>
  );
}

export default MissionCreator;
