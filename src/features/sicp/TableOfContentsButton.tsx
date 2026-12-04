import ControlButton from '../../commons/ui/ControlButton';

type TableOfContentsButtonProps = {
  handleOpenToc: () => void;
};

export function TableOfContentsButton({ handleOpenToc }: TableOfContentsButtonProps) {
  return <ControlButton label="Table of Contents" onClick={handleOpenToc} />;
}
