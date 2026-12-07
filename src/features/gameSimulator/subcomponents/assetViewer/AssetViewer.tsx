import type { TreeNodeInfo } from '@blueprintjs/core';
import { Icon, Tab, Tabs, Tooltip, Tree } from '@blueprintjs/core';
import { cloneDeep } from 'lodash-es';
import { useMemo, useState } from 'react';
import { useRequest } from 'src/commons/hooks/useRequest';
import {
  deleteS3File,
  fetchAssetPaths,
  s3AssetFolders,
} from 'src/features/gameSimulator/GameSimulatorService';

import AssetViewerPreview from './AssetViewerPreview';
import AssetViewerUpload from './AssetViewerUpload';
import { convertAssetPathsToTree, treeMap } from './AssetViewerUtils';

/**
 * This component renders the Asset Viewer component in the Game Simulator.
 *
 * It provides a preview of all the S3 asset files in a document tree format.
 * The selected asset will be available for preview.
 */
function AssetViewer() {
  const { value: assetPaths } = useRequest<string[]>(fetchAssetPaths, []);

  const [currentAsset, setCurrentAsset] = useState('');
  const generatedTree = useMemo(() => {
    const deleteIcon = (filePath: string): React.ReactElement => {
      const deleteFile = async () => {
        const confirm = window.confirm(`Are you sure you want to delete ${filePath}?`);
        alert(
          confirm
            ? await deleteS3File(filePath)
            : 'Please double check before deleting an asset!\nThere is NO undoing this action!',
        );
      };
      return (
        <Tooltip content="Delete">
          <Icon icon="trash" onClick={deleteFile} />
        </Tooltip>
      );
    };
    return convertAssetPathsToTree(assetPaths, deleteIcon, s3AssetFolders);
  }, [assetPaths]);
  const [editedTree, setEditedTree] = useState<{ paths: string[]; tree: TreeNodeInfo[] }>();
  const assetTree = editedTree?.paths === assetPaths ? editedTree.tree : generatedTree;

  const handleNodeClick = (nodeData: TreeNodeInfo, path: integer[]) => {
    const selectedPath = nodeData.id.toString();
    if (!nodeData.childNodes) {
      setCurrentAsset(selectedPath);
    }
    const newTree = cloneDeep(assetTree);
    const originallySelected = Tree.nodeFromPath(path, newTree).isSelected;
    treeMap(newTree, (node: TreeNodeInfo) => (node.isSelected = false));
    Tree.nodeFromPath(path, newTree).isSelected =
      originallySelected === null ? true : !originallySelected;
    Tree.nodeFromPath(path, newTree).isExpanded = !Tree.nodeFromPath(path, newTree).isExpanded;
    setEditedTree({ paths: assetPaths, tree: newTree });
  };

  return (
    <>
      <h3>View / Upload Assets</h3>
      <Tabs animate id="assetviewer" renderActiveTabPanelOnly>
        <Tab
          id="view"
          title="View Assets"
          panel={
            <>
              <AssetViewerPreview assetPath={currentAsset} />
              <hr />
              <br />
              <Tree contents={assetTree} onNodeClick={handleNodeClick} />
            </>
          }
        />
        <Tab id="upload" title="Upload Assets" panel={<AssetViewerUpload />} />
      </Tabs>
    </>
  );
}

export default AssetViewer;
