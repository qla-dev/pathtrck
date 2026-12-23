import { isCompanyOperationsRole } from '../../../lib/roles';
import { MorePackagingModal } from './MorePackagingModal';
import { RegisterVehicleModal } from '../RegisterVehicleModal';
import { AddWarehouseModal } from '../AddWarehouseModal/AddWarehouseModal';
import { AddressMapModal } from '../../maps/AddressMapModal';
import { AreaMapModal } from '../../maps/AreaMapModal';
import { RouteMapModal } from '../../maps/RouteMapModal';
import { DocumentDropzone } from '../DocumentDropzone';
import { ScanResultModal } from '../ScanResultModal';
import { PublishPropery } from './PublishPropery';
import { stopsOfSide, stopPosition, withStopPatch } from './routeStops';
import type { OwnedWarehouse } from './WarehouseFormFields';
import type { PostLoadForm } from './usePostLoad';

export function LoadDialogs({ form }: { form: PostLoadForm }) {
  const {
    u,
    draft,
    lang,
    setDraft,
    areaMapOpen,
    setAreaMapOpen,
    packagingOpen,
    setPackagingOpen,
    fieldOptions,
    fieldTitle,
    fieldExample,
    addressMap,
    addressMapStop,
    setAddressMap,
    routeMapOpen,
    setRouteMapOpen,
    routeMapStops,
    opsCompanyId,
    publishOpen,
    addWarehouseOpen,
    addVehicleOpen,
    transportOptions,
    publishDestination,
    selectPublishDestination,
    ownedWarehouses,
    selectOwnedWarehouse,
    publishVehicles,
    publishVehicleId,
    setPublishVehicleId,
    publishResourcesLoading,
    publishResourcesError,
    setPublishResourcesVersion,
    setAddWarehouseOpen,
    companyId,
    currentUser,
    setAddVehicleOpen,
    isSubmitting,
    receiptLoad,
    submitError,
    setPublishOpen,
    confirmPublication,
    setPublishVehicles,
    setOwnedWarehouses,
    dropzoneOpen,
    setDropzoneOpen,
    applyScan,
    viewingDocId,
    setViewingDocId,
    viewingDocument,
  } = form;

  return (
    <>
      <AreaMapModal
        open={areaMapOpen}
        lang={lang}
        title={u('postLoadModal.warehousePreferredArea', '')}
        initialQuery={draft.deliveryAddress || draft.deliveryCity}
        initialPosition={
          draft.deliveryLatitude && draft.deliveryLongitude ? [Number(draft.deliveryLatitude), Number(draft.deliveryLongitude)] : null
        }
        initialRadiusKm={Number(draft.deliveryRadiusKm) || 25}
        onClose={() => setAreaMapOpen(false)}
        onSelect={(location, radiusKm) => {
          setDraft((current) => ({
            ...current,
            deliveryPlaceType: 'Area',
            deliveryAddress: location.label,
            deliveryCity: location.city || current.deliveryCity,
            deliveryCountry: location.countryCode || current.deliveryCountry,
            deliveryLatitude: String(location.latitude),
            deliveryLongitude: String(location.longitude),
            deliveryRadiusKm: String(radiusKm),
          }));
          setAreaMapOpen(false);
        }}
      />
      {packagingOpen && (
        <MorePackagingModal
          lang={lang}
          entries={draft.extraPackaging}
          onSave={(entries) => setDraft((current) => ({ ...current, extraPackaging: entries }))}
          onClose={() => setPackagingOpen(false)}
          u={u}
          fieldOptions={fieldOptions}
          fieldExample={fieldExample}
          fieldTitle={fieldTitle}
        />
      )}
      <AddressMapModal
        open={addressMap !== null}
        lang={lang}
        title={addressMap?.side === 'delivery' ? u('postLoadModal.deliveryAddress', '') : u('postLoadModal.pickupAddress', '')}
        initialQuery={addressMapStop ? addressMapStop.address || addressMapStop.city : ''}
        initialPosition={addressMapStop ? stopPosition(addressMapStop) : null}
        onClose={() => setAddressMap(null)}
        onSelect={(location) => {
          if (!addressMap) return;
          setDraft((current) => {
            // A picked point can come back without a city or country name, so whatever the stop
            // already carried is kept rather than blanked.
            const target = stopsOfSide(current, addressMap.side)[addressMap.index];
            return withStopPatch(current, addressMap.side, addressMap.index, {
              address: location.label,
              city: location.city || target?.city || '',
              country: location.countryCode || target?.country || '',
              latitude: String(location.latitude),
              longitude: String(location.longitude),
            });
          });
          setAddressMap(null);
        }}
      />
      {routeMapStops.length >= 2 && (
        <RouteMapModal
          open={routeMapOpen}
          lang={lang}
          pickup={routeMapStops[0]}
          delivery={routeMapStops[routeMapStops.length - 1]}
          waypoints={routeMapStops.slice(1, -1)}
          onClose={() => setRouteMapOpen(false)}
        />
      )}
      <PublishPropery
        open={!opsCompanyId && publishOpen && !addWarehouseOpen && !addVehicleOpen}
        lang={lang}
        storage={draft.transportType === 'warehouse'}
        transportLabel={transportOptions.find((option) => option.id === draft.transportType)?.label || ''}
        destination={publishDestination}
        onDestination={selectPublishDestination}
        warehouses={ownedWarehouses}
        warehouseId={draft.warehouseId}
        onWarehouse={selectOwnedWarehouse}
        vehicles={publishVehicles}
        vehicleId={publishVehicleId}
        onVehicle={setPublishVehicleId}
        loading={publishResourcesLoading}
        resourceError={publishResourcesError}
        onRetry={() => setPublishResourcesVersion((value) => value + 1)}
        onCreateWarehouse={() => setAddWarehouseOpen(true)}
        onCreateVehicle={!companyId && isCompanyOperationsRole(currentUser?.role?.name) ? undefined : () => setAddVehicleOpen(true)}
        busy={isSubmitting}
        locked={Boolean(receiptLoad.current)}
        error={submitError}
        onClose={() => setPublishOpen(false)}
        onConfirm={() => void confirmPublication()}
      />
      <RegisterVehicleModal
        open={addVehicleOpen}
        lang={lang}
        ownerUserId={currentUser?.id}
        companyId={companyId}
        onClose={() => setAddVehicleOpen(false)}
        onCreated={(record) => {
          const vehicle = { id: Number(record.id), name: String(record.registration_number || record.name || record.id) };
          setPublishVehicles((current) => [...current.filter((item) => item.id !== vehicle.id), vehicle]);
          setPublishVehicleId(String(vehicle.id));
          selectPublishDestination('tracking');
          setAddVehicleOpen(false);
        }}
      />
      <AddWarehouseModal
        companyId={companyId}
        open={addWarehouseOpen}
        lang={lang}
        onClose={() => setAddWarehouseOpen(false)}
        onCreated={(record) => {
          const warehouse: OwnedWarehouse = {
            id: Number(record.id),
            name: String(record.name || ''),
            city: String(record.city || ''),
            countryCode: String(record.country_code || ''),
            address: String(record.address || ''),
            latitude: String(record.latitude ?? ''),
            longitude: String(record.longitude ?? ''),
          };
          setOwnedWarehouses((current) => [warehouse, ...current.filter((item) => item.id !== warehouse.id)]);
          selectOwnedWarehouse(warehouse);
          setAddWarehouseOpen(false);
        }}
      />
      <DocumentDropzone open={dropzoneOpen} onClose={() => setDropzoneOpen(false)} onApply={applyScan} />
      <ScanResultModal
        open={viewingDocId !== null}
        onClose={() => setViewingDocId(null)}
        imageDataUrl={viewingDocument?.imageDataUrl ?? null}
        result={viewingDocument?.result ?? null}
      />
    </>
  );
}
